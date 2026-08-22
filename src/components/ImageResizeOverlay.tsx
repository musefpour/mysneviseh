import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

export type ImageResizeHandle = 'nw' | 'ne' | 'sw' | 'se'

type Box = { top: number; left: number; width: number; height: number }

const MIN_WIDTH = 48

function measureImageBox(img: HTMLImageElement, layer: HTMLElement): Box {
  const i = img.getBoundingClientRect()
  const l = layer.getBoundingClientRect()
  return {
    top: i.top - l.top,
    left: i.left - l.left,
    width: i.width,
    height: i.height,
  }
}

type ImageResizeOverlayProps = {
  image: HTMLImageElement
  layerRef: React.RefObject<HTMLElement | null>
  onChange: () => void
  onDeselect: () => void
}

export function ImageResizeOverlay({
  image,
  layerRef,
  onChange,
  onDeselect,
}: ImageResizeOverlayProps) {
  const [box, setBox] = useState<Box | null>(null)
  const dragRef = useRef<{
    handle: ImageResizeHandle
    startX: number
    startY: number
    startW: number
    startH: number
    ratio: number
  } | null>(null)

  const refreshBox = useCallback(() => {
    const layer = layerRef.current
    if (!layer || !image.isConnected) {
      onDeselect()
      return
    }
    setBox(measureImageBox(image, layer))
  }, [image, layerRef, onDeselect])

  useLayoutEffect(() => {
    refreshBox()
  }, [refreshBox])

  useEffect(() => {
    image.classList.add('html-editor__image--selected')
    return () => {
      image.classList.remove('html-editor__image--selected')
    }
  }, [image])

  useEffect(() => {
    const editor = image.closest('.html-editor__content')
    const onScroll = () => refreshBox()
    const onWin = () => refreshBox()
    editor?.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onWin)
    window.addEventListener('scroll', onWin, true)

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshBox) : null
    ro?.observe(image)

    return () => {
      editor?.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onWin)
      window.removeEventListener('scroll', onWin, true)
      ro?.disconnect()
    }
  }, [image, refreshBox])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDeselect()
        return
      }
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      if (isFormField(e.target)) return
      e.preventDefault()
      const parent = image.parentNode
      image.remove()
      onDeselect()
      onChange()
      if (parent instanceof HTMLElement) parent.normalize()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [image, onChange, onDeselect])

  const onHandlePointerDown = (handle: ImageResizeHandle) => (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const rect = image.getBoundingClientRect()
    const ratio = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
      ratio,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onHandlePointerMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current
    if (!drag) return
    e.preventDefault()

    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY

    let nextW = drag.startW
    switch (drag.handle) {
      case 'se':
        nextW = drag.startW + dx
        break
      case 'sw':
        nextW = drag.startW - dx
        break
      case 'ne':
        nextW = drag.startW + dx
        break
      case 'nw':
        nextW = drag.startW - dx
        break
    }

    // اگر کشیدن عمودی غالب بود، از ارتفاع هم استفاده کن
    if (Math.abs(dy) > Math.abs(dx) * 1.2) {
      const nextH =
        drag.handle === 'nw' || drag.handle === 'ne'
          ? drag.startH - dy
          : drag.startH + dy
      nextW = nextH * drag.ratio
    }

    const layer = layerRef.current
    const maxW = layer ? layer.clientWidth - 8 : drag.startW * 4
    nextW = Math.min(Math.max(nextW, MIN_WIDTH), Math.max(maxW, MIN_WIDTH))

    const rounded = Math.round(nextW)
    image.style.width = `${rounded}px`
    image.style.height = 'auto'
    image.setAttribute('width', String(rounded))
    image.removeAttribute('height')
    if (!image.classList.contains('html-editor__image')) {
      image.classList.add('html-editor__image')
    }

    refreshBox()
  }

  const onHandlePointerUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!dragRef.current) return
    dragRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    onChange()
    refreshBox()
  }

  if (!box) return null

  const handles: ImageResizeHandle[] = ['nw', 'ne', 'sw', 'se']

  return (
    <div
      className="html-editor__img-resize"
      style={{
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
      }}
      aria-hidden
    >
      <div className="html-editor__img-resize-frame" />
      <span className="html-editor__img-resize-size">
        {Math.round(box.width)}×{Math.round(box.height)}
      </span>
      {handles.map((h) => (
        <span
          key={h}
          className={`html-editor__img-resize-handle html-editor__img-resize-handle--${h}`}
          onPointerDown={onHandlePointerDown(h)}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
        />
      ))}
    </div>
  )
}

function isFormField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/** نزدیک‌ترین img از target (خودش یا داخل) */
export function findEditorImage(target: EventTarget | null): HTMLImageElement | null {
  if (!(target instanceof Element)) return null
  if (target instanceof HTMLImageElement) return target
  return target.closest('img')
}
