import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Aperture,
  Ban,
  Circle,
  Contrast,
  Droplets,
  Frame,
  Layers2,
  SunMedium,
} from 'lucide-react'
import {
  applyImageAlign,
  applyImageEffect,
  applyImageWrap,
  getImageLayout,
  type ImageAlignMode,
  type ImageEffect,
  type ImageWrapMode,
} from '../lib/imageLayout'

export type ImageContextMenuState = {
  image: HTMLImageElement
  x: number
  y: number
}

type ImageContextMenuProps = {
  state: ImageContextMenuState
  onClose: () => void
  onChange: () => void
}

const II = { size: 15, strokeWidth: 2 } as const

type IconBtnProps = {
  title: string
  active?: boolean
  onClick: () => void
  children: ReactNode
}

function IconBtn({ title, active, onClick, children }: IconBtnProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={!!active}
      title={title}
      aria-label={title}
      className={`html-editor__img-menu-icon${active ? ' html-editor__img-menu-icon--active' : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/** آیکون‌های شماتیک چینش (شبیه Word) */
function WrapGlyph({ mode }: { mode: ImageWrapMode }) {
  const common = {
    viewBox: '0 0 24 24',
    width: 18,
    height: 18,
    'aria-hidden': true as const,
  }
  switch (mode) {
    case 'inline':
      return (
        <svg {...common}>
          <path d="M3 6h18M3 12h6M14 9.5h5v5h-5zM3 18h18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'square':
      return (
        <svg {...common}>
          <path d="M3 5h7M3 9h7M3 13h7M3 17h7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="12" y="6" width="9" height="12" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'tight':
      return (
        <svg {...common}>
          <path d="M3 5h8M3 9h6M3 13h6M3 17h8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="11" y="7" width="10" height="10" rx="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'through':
      return (
        <svg {...common}>
          <path d="M3 6h18M3 18h18M3 12h5M16 12h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'top-bottom':
      return (
        <svg {...common}>
          <path d="M3 4h18M3 20h18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="6" y="7.5" width="12" height="9" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'behind':
      return (
        <svg {...common}>
          <rect x="5" y="5" width="11" height="11" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
          <path d="M4 16h16M4 19h12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'front':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 10h16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
          <rect x="7" y="8" width="11" height="11" rx="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
  }
}

const WRAP_BTNS: ReadonlyArray<{ id: ImageWrapMode; title: string }> = [
  { id: 'inline', title: 'هم‌خط · In line' },
  { id: 'square', title: 'مربع · Square' },
  { id: 'tight', title: 'فشرده · Tight' },
  { id: 'through', title: 'عبور · Through' },
  { id: 'top-bottom', title: 'بالا و پایین · Top and bottom' },
  { id: 'behind', title: 'پشت متن · Behind text' },
  { id: 'front', title: 'روی متن · In front of text' },
]

const ALIGN_BTNS: ReadonlyArray<{
  id: ImageAlignMode
  title: string
  icon: ReactNode
}> = [
  { id: 'right', title: 'تراز راست', icon: <AlignRight {...II} /> },
  { id: 'center', title: 'تراز وسط', icon: <AlignCenter {...II} /> },
  { id: 'left', title: 'تراز چپ', icon: <AlignLeft {...II} /> },
]

const EFFECT_BTNS: ReadonlyArray<{
  id: ImageEffect
  title: string
  icon: ReactNode
}> = [
  { id: 'none', title: 'بدون افکت', icon: <Ban {...II} /> },
  { id: 'shadow', title: 'سایه', icon: <Layers2 {...II} /> },
  { id: 'soft-shadow', title: 'سایه نرم', icon: <Droplets {...II} /> },
  { id: 'border', title: 'حاشیه', icon: <Frame {...II} /> },
  { id: 'gold-frame', title: 'قاب طلایی', icon: <Aperture {...II} /> },
  {
    id: 'rounded',
    title: 'گوشه‌گرد',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden>
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    ),
  },
  { id: 'circle', title: 'دایره‌ای', icon: <Circle {...II} /> },
  { id: 'fade', title: 'محو', icon: <SunMedium {...II} /> },
  { id: 'grayscale', title: 'سیاه‌وسفید', icon: <Contrast {...II} /> },
  {
    id: 'sepia',
    title: 'سپیا',
    icon: <span className="html-editor__img-menu-glyph html-editor__img-menu-glyph--sepia">آ</span>,
  },
]

export function ImageContextMenu({ state, onClose, onChange }: ImageContextMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(() => getImageLayout(state.image))

  useEffect(() => {
    setLayout(getImageLayout(state.image))
  }, [state.image])

  useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current) return
      if (rootRef.current.contains(e.target as Node)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const t = window.setTimeout(() => {
      window.addEventListener('mousedown', onPointer)
    }, 0)
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pad = 8
    let { x, y } = state
    if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad
    if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad
    if (x < pad) x = pad
    if (y < pad) y = pad
    el.style.left = `${x}px`
    el.style.top = `${y}px`
  }, [state])

  const setWrap = (wrap: ImageWrapMode) => {
    applyImageWrap(state.image, wrap)
    setLayout(getImageLayout(state.image))
    onChange()
  }

  const setAlign = (align: ImageAlignMode) => {
    applyImageAlign(state.image, align)
    setLayout(getImageLayout(state.image))
    onChange()
  }

  const setEffect = (effect: ImageEffect) => {
    applyImageEffect(state.image, effect)
    setLayout(getImageLayout(state.image))
    onChange()
  }

  return (
    <div
      ref={rootRef}
      className="html-editor__img-menu"
      role="menu"
      aria-label="تنظیمات عکس"
      style={{ left: state.x, top: state.y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="html-editor__img-menu-bar" />

      <section className="html-editor__img-menu-section">
        <div className="html-editor__img-menu-title">چینش</div>
        <div className="html-editor__img-menu-grid html-editor__img-menu-grid--wrap">
          {WRAP_BTNS.map((opt) => (
            <IconBtn
              key={opt.id}
              title={opt.title}
              active={layout.wrap === opt.id}
              onClick={() => setWrap(opt.id)}
            >
              <WrapGlyph mode={opt.id} />
            </IconBtn>
          ))}
        </div>
      </section>

      <section className="html-editor__img-menu-section">
        <div className="html-editor__img-menu-title">تراز</div>
        <div className="html-editor__img-menu-grid html-editor__img-menu-grid--align">
          {ALIGN_BTNS.map((opt) => (
            <IconBtn
              key={opt.id}
              title={opt.title}
              active={layout.align === opt.id}
              onClick={() => setAlign(opt.id)}
            >
              {opt.icon}
            </IconBtn>
          ))}
        </div>
      </section>

      <section className="html-editor__img-menu-section">
        <div className="html-editor__img-menu-title">افکت</div>
        <div className="html-editor__img-menu-grid html-editor__img-menu-grid--fx">
          {EFFECT_BTNS.map((opt) => (
            <IconBtn
              key={opt.id}
              title={opt.title}
              active={layout.effect === opt.id}
              onClick={() => setEffect(opt.id)}
            >
              {opt.icon}
            </IconBtn>
          ))}
        </div>
      </section>
    </div>
  )
}
