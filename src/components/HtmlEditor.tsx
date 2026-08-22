import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeftToLine,
  ArrowRightToLine,
  Bold,
  Bookmark,
  Brackets,
  Calendar,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Clock,
  Code2,
  FileDown,
  FileText,
  Highlighter,
  Image,
  ImagePlus,
  Indent,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Outdent,
  Paintbrush,
  Palette,
  Printer,
  Redo2,
  RemoveFormatting,
  Smile,
  SpellCheck,
  SquareSplitHorizontal,
  Strikethrough,
  Subscript,
  Sun,
  Superscript,
  Table,
  TextCursorInput,
  Type,
  Underline,
  Undo2,
  Unlink,
  WrapText,
  CodeXml,
  LoaderCircle,
  WifiOff,
} from 'lucide-react'

import './HtmlEditor.css'
import { ImageResizeOverlay, findEditorImage } from './ImageResizeOverlay'
import {
  ImageContextMenu,
  type ImageContextMenuState,
} from './ImageContextMenu'
import { defaultImageClassName } from '../lib/imageLayout'

import { validateLicense } from '../lib/validateLicense'
import {
  formatJalaliDate,
  formatJalaliDateLong,
  formatJalaliDateTime,
} from '../lib/jalaliDate'
import {
  COLOR_PALETTES,
  DEFAULT_COLOR_PALETTE,
  DEFAULT_CUSTOM_PALETTE,
  PALETTE_STORAGE_KEY,
  customPaletteCssVars,
  customPaletteSwatches,
  isColorPaletteId,
  persistCustomPalette,
  readStoredCustomPalette,
  readStoredPalette,
  toInputHex,
  type ColorPaletteId,
  type CustomPaletteColors,
} from '../lib/colorPalettes'
import {
  CONNECTION_ERROR_MESSAGE,
  CONNECTION_LOADING_MESSAGE,
  EDITOR_LOCALES,
  isEditorLocale,
  localeDir,
  persistLocale,
  readStoredLocale,
  type EditorLocale,
} from '../lib/editorLocale'
import { toolbarText, type ToolbarI18nKey } from '../lib/toolbarI18n'
import { LocaleFlag } from '../lib/localeFlags'
import {
  currentPageUrl,
  reportTelemetryLoad,
  resolveHtmlEditorApiKey,
} from '../lib/telemetry'

const TI = { size: 17, strokeWidth: 2 } as const

const THEME_STORAGE_KEY = 'mysnevise-theme'

function readInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const EMPTY_HTML = '<p><br></p>'

export type EditorBootStatus = 'loading' | 'ok' | 'error'

const PRINT_DOCUMENT_STYLES = `
  * { box-sizing: border-box; }
  body { font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 16px; line-height: 1.6; color: #111; padding: 24px; max-width: 800px; margin: 0 auto; }
  img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; width: 100%; margin: 10px 0; }
  td, th { border: 1px solid #ccc; padding: 8px; }
  .html-editor__form-data { width: auto; max-width: 100%; }
  .html-editor__form-data th, .html-editor__form-data td { padding: 4px 8px; font-size: 13px; }
  blockquote { margin: 0.75em 0; padding: 8px 14px; border-inline-start: 4px solid #9333ea; background: #f4f4f5; }
  pre { font-family: ui-monospace, Consolas, monospace; font-size: 14px; padding: 12px; border-radius: 8px; background: #f4f3ec; overflow-x: auto; white-space: pre-wrap; }
  ul, ol { margin: 0 0 0.75em; padding-inline-start: 1.5em; }
  h1, h2, h3 { margin: 0.6em 0 0.35em; line-height: 1.25; }
  a { color: #9333ea; text-decoration: none; }
  .html-editor__footnotes { margin-top: 1.25em; padding-top: 12px; border-top: 1px dashed #ccc; font-size: 14px; }
  .html-editor__page-break { break-after: page; page-break-after: always; height: 1px; margin: 0; padding: 0; border: 0; overflow: hidden; }
  .html-editor__page-break-label { display: none; }
  @media print { body { padding: 12px; } }
`

function exec(cmd: string, value?: string) {
  document.execCommand(cmd, false, value)
}

function tryInsertText(text: string): boolean {
  try {
    document.execCommand('insertText', false, text)
    return true
  } catch {
    return false
  }
}

function tryInsertHtml(html: string): boolean {
  try {
    document.execCommand('insertHTML', false, html)
    return true
  } catch {
    return false
  }
}

function tableRowIsEmpty(tr: HTMLTableRowElement): boolean {
  return Array.from(tr.cells).every((cell) => {
    const t = (cell.textContent ?? '').replace(/\u00a0/g, ' ').trim()
    return t.length === 0
  })
}

function growFormDataTableIfNeeded(root: HTMLElement | null) {
  if (!root) return
  const sel = window.getSelection?.()
  if (!sel || sel.rangeCount === 0) return
  const node = sel.anchorNode
  if (!node || !root.contains(node)) return
  const el = node instanceof Element ? node : node.parentElement
  const table = el?.closest('table.html-editor__form-data') as HTMLTableElement | null
  if (!table || !root.contains(table)) return
  const currentRow = el?.closest('tr')
  if (!currentRow || currentRow.closest('thead')) return
  const tbody = currentRow.parentElement
  if (!tbody) return
  const bodyRows = Array.from(tbody.children).filter((n): n is HTMLTableRowElement => n instanceof HTMLTableRowElement)
  const last = bodyRows[bodyRows.length - 1]
  if (!last || currentRow !== last) return
  if (tableRowIsEmpty(last)) return
  const cols = last.cells.length || 2
  const tr = document.createElement('tr')
  for (let i = 0; i < cols; i++) {
    const td = document.createElement('td')
    td.appendChild(document.createElement('br'))
    tr.appendChild(td)
  }
  tbody.appendChild(tr)
}

function escapeHtml(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function stripTags(html: string): string {
  const d = document.createElement('div')
  d.innerHTML = html
  return d.textContent ?? ''
}

type ToolbarButtonProps = {
  label: ReactNode
  title: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  icon?: boolean
}

function ToolbarButton({
  label,
  title,
  onClick,
  active,
  disabled,
  icon,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={`editor-toolbar__btn${active ? ' editor-toolbar__btn--active' : ''}${icon ? ' editor-toolbar__btn--icon' : ''}`}
      title={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

function ToolbarDivider() {
  return <span className="editor-toolbar__divider" aria-hidden />
}

function LocaleFlagSwitch({
  locale,
  onLocaleChange,
  title,
}: {
  locale: EditorLocale
  onLocaleChange: (locale: EditorLocale) => void
  title: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="editor-locale-flags" ref={rootRef}>
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`editor-locale-flags__btn${open ? ' editor-locale-flags__btn--active' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <LocaleFlag locale={locale} />
      </button>
      {open && (
        <div className="editor-locale-flags__menu" role="listbox" aria-label={title}>
          {EDITOR_LOCALES.map((l) => (
            <button
              key={l.id}
              type="button"
              role="option"
              title={l.label}
              aria-label={l.label}
              aria-selected={locale === l.id}
              className={`editor-locale-flags__option${locale === l.id ? ' editor-locale-flags__option--active' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onLocaleChange(l.id)
                setOpen(false)
              }}
            >
              <LocaleFlag locale={l.id} />
              <span className="editor-locale-flags__name">{l.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PaletteSwatches({ colors }: { colors: readonly string[] }) {
  return (
    <span className="editor-toolbar__palette-swatches" aria-hidden>
      {colors.map((c) => (
        <span key={c} className="editor-toolbar__palette-swatch" style={{ background: c }} />
      ))}
    </span>
  )
}

function PalettePicker({
  palette,
  customColors,
  onPaletteChange,
  onCustomColorsChange,
  title,
  customLabel,
  accentLabel,
  goldLabel,
}: {
  palette: ColorPaletteId
  customColors: CustomPaletteColors
  onPaletteChange: (palette: ColorPaletteId) => void
  onCustomColorsChange: (colors: CustomPaletteColors) => void
  title: string
  customLabel: string
  accentLabel: string
  goldLabel: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const colorInputActive = useRef(false)
  const swatches =
    palette === 'custom'
      ? customPaletteSwatches(customColors)
      : (COLOR_PALETTES.find((p) => p.id === palette)?.swatches ?? COLOR_PALETTES[0].swatches)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (colorInputActive.current) return
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="editor-toolbar__palette-wrap" ref={rootRef}>
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`editor-toolbar__palette-trigger${open ? ' editor-toolbar__palette-trigger--active' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <Palette {...TI} aria-hidden />
        <PaletteSwatches colors={swatches} />
      </button>
      {open && (
        <div className="editor-toolbar__palette-menu" role="listbox" aria-label={title}>
          {COLOR_PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="option"
              aria-selected={palette === p.id}
              className={`editor-toolbar__palette-option${palette === p.id ? ' editor-toolbar__palette-option--active' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onPaletteChange(p.id)
                setOpen(false)
              }}
            >
              <PaletteSwatches colors={p.swatches} />
              <span>{p.label}</span>
            </button>
          ))}
          <div className="editor-toolbar__palette-custom">
            <button
              type="button"
              role="option"
              aria-selected={palette === 'custom'}
              className={`editor-toolbar__palette-option${palette === 'custom' ? ' editor-toolbar__palette-option--active' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPaletteChange('custom')}
            >
              <PaletteSwatches colors={customPaletteSwatches(customColors)} />
              <span>{customLabel}</span>
            </button>
            <div className="editor-toolbar__palette-pickers">
              <label className="editor-toolbar__palette-picker">
                <span>{accentLabel}</span>
                <input
                  type="color"
                  value={toInputHex(customColors.accent)}
                  aria-label={accentLabel}
                  onFocus={() => {
                    colorInputActive.current = true
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      colorInputActive.current = false
                    }, 250)
                  }}
                  onChange={(e) => {
                    onCustomColorsChange({ ...customColors, accent: e.target.value })
                  }}
                />
              </label>
              <label className="editor-toolbar__palette-picker">
                <span>{goldLabel}</span>
                <input
                  type="color"
                  value={toInputHex(customColors.gold)}
                  aria-label={goldLabel}
                  onFocus={() => {
                    colorInputActive.current = true
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      colorInputActive.current = false
                    }, 250)
                  }}
                  onChange={(e) => {
                    onCustomColorsChange({ ...customColors, gold: e.target.value })
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

type EmojiCompact = {
  hexcode: string
  label: string
  unicode: string
}

function isValidChar(ch: string): boolean {
  if (!ch) return false
  const cp = ch.codePointAt(0)
  if (!cp) return false
  if (cp >= 0xd800 && cp <= 0xdfff) return false
  return true
}

function buildSymbolList(): string[] {
  const ranges: Array<[number, number]> = [
    [0x2000, 0x206f], // General punctuation
    [0x20a0, 0x20cf], // Currency symbols
    [0x2100, 0x214f], // Letterlike symbols
    [0x2190, 0x21ff], // Arrows
    [0x2200, 0x22ff], // Mathematical operators
    [0x2300, 0x23ff], // Misc technical
    [0x2460, 0x24ff], // Enclosed alphanumerics
    [0x2500, 0x257f], // Box drawing
    [0x2580, 0x259f], // Block elements
    [0x25a0, 0x25ff], // Geometric shapes
    [0x2600, 0x26ff], // Misc symbols
    [0x2700, 0x27bf], // Dingbats
    [0x27c0, 0x27ef], // Misc math symbols-A
    [0x27f0, 0x27ff], // Supplemental arrows-A
    [0x2900, 0x297f], // Supplemental arrows-B
    [0x2a00, 0x2aff], // Supplemental math operators
  ]

  const out: string[] = []
  for (const [start, end] of ranges) {
    for (let cp = start; cp <= end; cp++) {
      const ch = String.fromCodePoint(cp)
      if (isValidChar(ch)) out.push(ch)
    }
  }
  return Array.from(new Set(out))
}

type HtmlEditorCoreProps = {
  /** پس از خطای شبکه یا رد لایسنس، بنر «حالت رایگان» نشان داده می‌شود */
  licenseMode?: 'full' | 'free'
  /** متن تکمیلی کوتاه کنار بنر (مثلاً دلیل خطا) */
  freeBannerHint?: string
  /** وضعیت اتصال اولیه: لودینگ/خطا فقط در فوتر */
  bootStatus?: EditorBootStatus
  /** پالت کنترل‌شده از بیرون */
  palette?: ColorPaletteId
  /** پالت اولیه وقتی کنترل‌نشده است */
  defaultPalette?: ColorPaletteId
  onPaletteChange?: (palette: ColorPaletteId) => void
  customPalette?: CustomPaletteColors
  defaultCustomPalette?: CustomPaletteColors
  onCustomPaletteChange?: (colors: CustomPaletteColors) => void
  locale: EditorLocale
  onLocaleChange: (locale: EditorLocale) => void
}

function HtmlEditorCore({
  licenseMode = 'full',
  freeBannerHint,
  bootStatus = 'ok',
  palette: paletteProp,
  defaultPalette = DEFAULT_COLOR_PALETTE,
  onPaletteChange,
  customPalette: customPaletteProp,
  defaultCustomPalette = DEFAULT_CUSTOM_PALETTE,
  onCustomPaletteChange,
  locale,
  onLocaleChange,
}: HtmlEditorCoreProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const sourceRef = useRef<HTMLTextAreaElement>(null)
  const filePickerRef = useRef<HTMLInputElement>(null)
  const colorForeRef = useRef<HTMLInputElement>(null)
  const colorBackRef = useRef<HTMLInputElement>(null)
  const glyphPickerScrollRef = useRef<HTMLDivElement>(null)
  const savedSelectionRef = useRef<Range | null>(null)
  const editorBootstrapped = useRef(false)
  const [html, setHtml] = useState(EMPTY_HTML)
  const [sourceMode, setSourceMode] = useState(false)
  const [sourceDraft, setSourceDraft] = useState(EMPTY_HTML)
  const [headingMenuKey, setHeadingMenuKey] = useState(0)
  const [wordWrap, setWordWrap] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [spellCheckEnabled, setSpellCheckEnabled] = useState(true)
  const [lineHeight, setLineHeight] = useState(1.6)
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme)
  const [paletteInternal, setPaletteInternal] = useState<ColorPaletteId>(() =>
    readStoredPalette(defaultPalette),
  )
  const [customColorsInternal, setCustomColorsInternal] = useState<CustomPaletteColors>(() =>
    readStoredCustomPalette(defaultCustomPalette),
  )
  const palette = paletteProp ?? paletteInternal
  const customColors = customPaletteProp ?? customColorsInternal
  const editorReady = bootStatus === 'ok'
  const customCssVars = useMemo(
    () => (palette === 'custom' ? customPaletteCssVars(customColors, theme) : undefined),
    [palette, customColors, theme],
  )
  const tt = (key: ToolbarI18nKey) => toolbarText(locale, key)
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null)
  const imageResizeLayerRef = useRef<HTMLDivElement>(null)
  const [imageMenu, setImageMenu] = useState<ImageContextMenuState | null>(null)
  const [imageLayoutTick, setImageLayoutTick] = useState(0)

  const setPalette = useCallback(
    (next: ColorPaletteId) => {
      if (!isColorPaletteId(next)) return
      if (paletteProp === undefined) {
        setPaletteInternal(next)
      }
      onPaletteChange?.(next)
    },
    [onPaletteChange, paletteProp],
  )

  const setCustomPaletteColors = useCallback(
    (next: CustomPaletteColors) => {
      if (customPaletteProp === undefined) {
        setCustomColorsInternal(next)
      }
      onCustomPaletteChange?.(next)
      setPalette('custom')
    },
    [customPaletteProp, onCustomPaletteChange, setPalette],
  )

  const clearSelectedImage = useCallback(() => {
    setSelectedImage(null)
    setImageMenu(null)
  }, [])

  const [glyphPickerOpen, setGlyphPickerOpen] = useState(false)
  const [glyphPickerTab, setGlyphPickerTab] = useState<'emoji' | 'symbol'>('emoji')
  const [emojiQuery, setEmojiQuery] = useState('')
  const [symbolQuery, setSymbolQuery] = useState('')
  const [emojiItems, setEmojiItems] = useState<string[]>([])
  const [symbolItems] = useState<string[]>(() => buildSymbolList())
  const [emojiLimit, setEmojiLimit] = useState(500)

  const emojiFiltered = useMemo(
    () => emojiItems.filter((e) => (emojiQuery.trim() ? e.includes(emojiQuery.trim()) : true)),
    [emojiItems, emojiQuery],
  )

  const symbolFiltered = useMemo(
    () => symbolItems.filter((s) => (symbolQuery.trim() ? s.includes(symbolQuery.trim()) : true)),
    [symbolItems, symbolQuery],
  )

  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [linkCaption, setLinkCaption] = useState('')
  const [linkUrl, setLinkUrl] = useState('https://')

  const [tableDialogOpen, setTableDialogOpen] = useState(false)
  const [tableRows, setTableRows] = useState(2)
  const [tableCols, setTableCols] = useState(2)
  const [tableBorderWidth, setTableBorderWidth] = useState(1)
  const [tableBorderColor, setTableBorderColor] = useState('#e5e4e7')

  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [mediaKind, setMediaKind] = useState<'video' | 'audio'>('video')
  const [mediaUrl, setMediaUrl] = useState('')

  const [footnoteDialogOpen, setFootnoteDialogOpen] = useState(false)
  const [footnoteBody, setFootnoteBody] = useState('')

  const formatPaintStylesRef = useRef<Record<string, string> | null>(null)
  const [formatPaintCopied, setFormatPaintCopied] = useState(false)

  const [, setTick] = useState(0)

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    if (paletteProp !== undefined) return
    localStorage.setItem(PALETTE_STORAGE_KEY, paletteInternal)
  }, [paletteInternal, paletteProp])

  useEffect(() => {
    if (customPaletteProp !== undefined) return
    persistCustomPalette(customColorsInternal)
  }, [customColorsInternal, customPaletteProp])

  const focusEditor = useCallback(() => {
    editorRef.current?.focus()
  }, [])

  const saveSelection = useCallback(() => {
    const root = editorRef.current
    if (!root) return
    const sel = window.getSelection?.()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    const common =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? (range.commonAncestorContainer as Element)
        : range.commonAncestorContainer.parentElement
    if (!common || !root.contains(common)) return
    savedSelectionRef.current = range.cloneRange()
  }, [])

  const restoreSelection = useCallback(() => {
    const range = savedSelectionRef.current
    if (!range) return
    const sel = window.getSelection?.()
    if (!sel) return
    sel.removeAllRanges()
    sel.addRange(range)
  }, [])

  const focusSource = useCallback(() => {
    sourceRef.current?.focus()
  }, [])

  const run = useCallback(
    (cmd: string, value?: string) => {
      focusEditor()
      restoreSelection()
      exec(cmd, value)
      refresh()
    },
    [focusEditor, refresh, restoreSelection],
  )

  const syncFromDom = useCallback(() => {
    const el = editorRef.current
    if (el) setHtml(el.innerHTML)
  }, [])

  const applyTextColor = useCallback(
    (hex: string) => {
      if (sourceMode) return
      focusEditor()
      restoreSelection()
      exec('foreColor', hex)
      refresh()
      syncFromDom()
    },
    [focusEditor, refresh, restoreSelection, sourceMode, syncFromDom],
  )

  const applyHighlightColor = useCallback(
    (hex: string) => {
      if (sourceMode) return
      focusEditor()
      restoreSelection()
      try {
        if (!document.execCommand('hiliteColor', false, hex)) {
          document.execCommand('backColor', false, hex)
        }
      } catch {
        try {
          document.execCommand('backColor', false, hex)
        } catch {
          /* ignore */
        }
      }
      refresh()
      syncFromDom()
    },
    [focusEditor, refresh, restoreSelection, sourceMode, syncFromDom],
  )

  const insertText = useCallback(
    (text: string) => {
      if (!text) return
      if (sourceMode) {
        focusSource()
        const el = sourceRef.current
        if (!el) return
        const start = el.selectionStart ?? 0
        const end = el.selectionEnd ?? start
        const next = sourceDraft.slice(0, start) + text + sourceDraft.slice(end)
        setSourceDraft(next)
        queueMicrotask(() => {
          const n = start + text.length
          el.setSelectionRange(n, n)
        })
        return
      }

      focusEditor()
      restoreSelection()
      const ok = tryInsertText(text) || tryInsertHtml(text)
      if (!ok) return
      refresh()
      syncFromDom()
    },
    [focusEditor, focusSource, refresh, restoreSelection, sourceDraft, sourceMode, syncFromDom],
  )

  const insertHtml = useCallback(
    (htmlToInsert: string) => {
      if (!htmlToInsert) return
      if (sourceMode) {
        insertText(htmlToInsert)
        return
      }
      focusEditor()
      restoreSelection()
      const ok = tryInsertHtml(htmlToInsert) || tryInsertText(stripTags(htmlToInsert))
      if (!ok) return
      refresh()
      syncFromDom()
    },
    [focusEditor, insertText, refresh, restoreSelection, sourceMode, syncFromDom],
  )

  const applyDirectionToSelection = useCallback(
    (dir: 'rtl' | 'ltr') => {
      if (sourceMode) return
      const root = editorRef.current
      if (!root) return
      const sel = window.getSelection?.()
      if (!sel || sel.rangeCount === 0) return
      const range = sel.getRangeAt(0)

      const common =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as Element)
          : range.commonAncestorContainer.parentElement
      if (!common) return

      const blocks = Array.from(
        common.querySelectorAll('p,div,li,blockquote,td,th,pre,h1,h2,h3,h4,h5,h6'),
      ).filter((n) => root.contains(n) && range.intersectsNode(n))

      if (blocks.length > 0) {
        for (const b of blocks) (b as HTMLElement).setAttribute('dir', dir)
        refresh()
        syncFromDom()
        return
      }

      const startEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as Element)
          : range.startContainer.parentElement
      const block = startEl?.closest('p,div,li,blockquote,td,th,pre,h1,h2,h3,h4,h5,h6') as
        | HTMLElement
        | null
      if (block && root.contains(block)) {
        block.setAttribute('dir', dir)
        refresh()
        syncFromDom()
        return
      }

      if (!range.collapsed) {
        insertHtml(`<span dir="${dir}">${escapeHtml(sel.toString())}</span>`)
      }
    },
    [insertHtml, refresh, sourceMode, syncFromDom],
  )

  const openLinkDialog = useCallback(() => {
    const selectionText = sourceMode ? '' : (window.getSelection?.()?.toString() ?? '')
    setLinkCaption(selectionText || 'لینک')
    setLinkUrl('https://')
    setLinkDialogOpen(true)
  }, [sourceMode])

  const confirmLinkDialog = useCallback(() => {
    const caption = linkCaption.trim()
    const url = linkUrl.trim()
    if (!caption || !url) return
    insertHtml(
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(caption)}</a>`,
    )
    setLinkDialogOpen(false)
  }, [insertHtml, linkCaption, linkUrl])

  const openTableDialog = useCallback(() => {
    setTableRows(2)
    setTableCols(2)
    setTableBorderWidth(1)
    setTableBorderColor('#e5e4e7')
    setTableDialogOpen(true)
  }, [])

  const confirmTableDialog = useCallback(() => {
    const r = Math.max(1, Math.min(20, tableRows))
    const c = Math.max(1, Math.min(12, tableCols))
    const w = Math.max(1, Math.min(10, tableBorderWidth))
    const color = tableBorderColor.trim() || '#e5e4e7'
    const rows = Array.from({ length: r }, () => {
      const cells = Array.from({ length: c }, () => '<td>&nbsp;</td>').join('')
      return `<tr>${cells}</tr>`
    }).join('')
    insertHtml(
      `<table class="html-editor__table" style="--tbl-border-width:${w}px;--tbl-border-color:${escapeHtml(color)}"><tbody>${rows}</tbody></table>`,
    )
    setTableDialogOpen(false)
  }, [insertHtml, tableBorderColor, tableBorderWidth, tableCols, tableRows])

  const confirmMediaDialog = useCallback(() => {
    const url = mediaUrl.trim()
    if (!url) return
    if (mediaKind === 'video') {
      insertHtml(
        `<video class="html-editor__media" controls src="${escapeHtml(url)}">مرورگر شما ویدئو را پشتیبانی نمی‌کند.</video>`,
      )
    } else {
      insertHtml(
        `<audio class="html-editor__media" controls src="${escapeHtml(url)}">مرورگر شما صوت را پشتیبانی نمی‌کند.</audio>`,
      )
    }
    setMediaDialogOpen(false)
  }, [insertHtml, mediaKind, mediaUrl])

  const nextFootnoteIndexFromHtml = useCallback((s: string) => {
    let max = 0
    const re = /data-footnote-id="(\d+)"/g
    let m: RegExpExecArray | null
    while ((m = re.exec(s))) {
      const v = Number(m[1])
      if (Number.isFinite(v)) max = Math.max(max, v)
    }
    return max + 1
  }, [])

  const nextFootnoteIndexFromDom = useCallback((root: HTMLElement) => {
    let max = 0
    root.querySelectorAll('a[data-footnote-id]').forEach((el) => {
      const v = Number(el.getAttribute('data-footnote-id'))
      if (Number.isFinite(v)) max = Math.max(max, v)
    })
    return max + 1
  }, [])

  const insertFootnote = useCallback(
    (body: string) => {
      const text = body.trim()
      if (!text) return
      const refHtml = (n: number) =>
        `<sup><a class="html-editor__footnote-ref" href="#fn-${n}" id="fnref-${n}" data-footnote-id="${n}">${n}</a></sup>`
      const liHtml = (n: number) =>
        `<li id="fn-${n}"><a class="html-editor__footnote-back" href="#fnref-${n}">↑</a> ${escapeHtml(text)}</li>`

      if (sourceMode) {
        const el = sourceRef.current
        const start = el?.selectionStart ?? 0
        const end = el?.selectionEnd ?? start
        const n = nextFootnoteIndexFromHtml(sourceDraft)
        const ref = refHtml(n)
        const li = liHtml(n)
        let draft = sourceDraft.slice(0, start) + ref + sourceDraft.slice(end)
        const listRe = /(<ol class="html-editor__footnotes-list">)([\s\S]*?)(<\/ol>)/
        if (listRe.test(draft)) {
          draft = draft.replace(listRe, (_, open: string, mid: string, close: string) => `${open}${mid}${li}${close}`)
        } else {
          draft += `\n<div class="html-editor__footnotes"><p class="html-editor__footnotes-title">پانوشت‌ها</p><ol class="html-editor__footnotes-list">${li}</ol></div>`
        }
        setSourceDraft(draft)
        queueMicrotask(() => {
          if (el) {
            const pos = start + ref.length
            el.setSelectionRange(pos, pos)
          }
        })
        return
      }

      focusEditor()
      restoreSelection()
      const root = editorRef.current
      if (!root) return
      const n = nextFootnoteIndexFromDom(root)
      const ref = refHtml(n)
      let sec = root.querySelector('.html-editor__footnotes')
      let ol = sec?.querySelector('ol.html-editor__footnotes-list') as HTMLOListElement | null
      if (!sec) {
        sec = document.createElement('div')
        sec.className = 'html-editor__footnotes'
        sec.innerHTML =
          '<p class="html-editor__footnotes-title">پانوشت‌ها</p><ol class="html-editor__footnotes-list"></ol>'
        root.appendChild(sec)
        ol = sec.querySelector('ol') as HTMLOListElement
      }
      const liEl = document.createElement('li')
      liEl.id = `fn-${n}`
      liEl.innerHTML = `<a class="html-editor__footnote-back" href="#fnref-${n}">↑</a> ${escapeHtml(text)}`
      ol!.appendChild(liEl)
      tryInsertHtml(ref)
      refresh()
      syncFromDom()
    },
    [
      focusEditor,
      nextFootnoteIndexFromDom,
      nextFootnoteIndexFromHtml,
      refresh,
      restoreSelection,
      sourceDraft,
      sourceMode,
      syncFromDom,
    ],
  )

  const confirmFootnoteDialog = useCallback(() => {
    insertFootnote(footnoteBody)
    setFootnoteDialogOpen(false)
    setFootnoteBody('')
  }, [footnoteBody, insertFootnote])

  const captureFormatStyles = useCallback((): Record<string, string> | null => {
    const root = editorRef.current
    if (!root || sourceMode) return null
    const sel = window.getSelection?.()
    if (!sel?.rangeCount) return null
    let node: Node | null = sel.anchorNode
    if (!node) return null
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement
    const el = node as HTMLElement | null
    if (!el || !root.contains(el)) return null
    const cs = getComputedStyle(el)
    const bg = cs.backgroundColor
    return {
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      textDecorationLine: cs.textDecorationLine,
      textDecoration: cs.textDecoration,
      color: cs.color,
      backgroundColor:
        bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' ? '' : bg,
      fontSize: cs.fontSize,
      fontFamily: cs.fontFamily,
    }
  }, [sourceMode])

  const applyFormatPaint = useCallback(
    (styles: Record<string, string>) => {
      const root = editorRef.current
      if (!root || sourceMode) return
      focusEditor()
      restoreSelection()
      const sel = window.getSelection?.()
      if (!sel?.rangeCount) return
      const range = sel.getRangeAt(0)
      if (range.collapsed) return

      const span = document.createElement('span')
      span.className = 'html-editor__format-painted'
      span.style.fontWeight = styles.fontWeight
      span.style.fontStyle = styles.fontStyle
      span.style.textDecoration = styles.textDecorationLine || styles.textDecoration || ''
      span.style.color = styles.color
      if (styles.backgroundColor) span.style.backgroundColor = styles.backgroundColor
      span.style.fontSize = styles.fontSize
      span.style.fontFamily = styles.fontFamily

      const frag = range.extractContents()
      span.appendChild(frag)
      range.insertNode(span)

      sel.removeAllRanges()
      const nr = document.createRange()
      nr.selectNodeContents(span)
      nr.collapse(false)
      sel.addRange(nr)

      refresh()
      syncFromDom()
    },
    [focusEditor, refresh, restoreSelection, sourceMode, syncFromDom],
  )

  const handleFormatPainter = useCallback(() => {
    if (sourceMode) return
    if (formatPaintStylesRef.current) {
      applyFormatPaint(formatPaintStylesRef.current)
      formatPaintStylesRef.current = null
      setFormatPaintCopied(false)
      return
    }
    saveSelection()
    focusEditor()
    restoreSelection()
    const styles = captureFormatStyles()
    if (!styles) return
    formatPaintStylesRef.current = styles
    setFormatPaintCopied(true)
  }, [applyFormatPaint, captureFormatStyles, focusEditor, restoreSelection, saveSelection, sourceMode])

  useEffect(() => {
    if (sourceMode || editorBootstrapped.current) return
    const el = editorRef.current
    if (el) {
      el.innerHTML = EMPTY_HTML
      editorBootstrapped.current = true
    }
  }, [sourceMode])

  useEffect(() => {
    if (!glyphPickerOpen) return
    let cancelled = false
    ;(async () => {
      const mod = (await import('emojibase-data/en/compact.json')) as unknown as {
        default: EmojiCompact[]
      }
      if (cancelled) return
      setEmojiItems(mod.default.map((e) => e.unicode).filter(Boolean))
    })()
    return () => {
      cancelled = true
    }
  }, [glyphPickerOpen])

  const onGlyphPickerScroll = useCallback(() => {
    const el = glyphPickerScrollRef.current
    if (!el || glyphPickerTab !== 'emoji') return
    if (el.scrollHeight - el.scrollTop - el.clientHeight > 80) return
    setEmojiLimit((n) => {
      const cap = emojiFiltered.length
      if (n >= cap) return n
      return Math.min(n + 500, cap)
    })
  }, [emojiFiltered.length, glyphPickerTab])

  const openGlyphPicker = useCallback((tab: 'emoji' | 'symbol') => {
    if (tab === 'emoji') setEmojiLimit(500)
    setGlyphPickerTab(tab)
    setGlyphPickerOpen(true)
  }, [])

  useEffect(() => {
    if (!glyphPickerOpen) return
    const t = window.setTimeout(() => {
      const el = glyphPickerScrollRef.current
      if (el) el.scrollTop = 0
    }, 0)
    return () => clearTimeout(t)
  }, [glyphPickerOpen, glyphPickerTab])

  useEffect(() => {
    if (!isFullscreen) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isFullscreen])

  useEffect(() => {
    if (!isFullscreen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isFullscreen])

  const toggleSource = useCallback(() => {
    if (sourceMode) {
      setHtml(sourceDraft)
      setSourceMode(false)
      queueMicrotask(() => {
        const el = editorRef.current
        if (el) {
          el.innerHTML = sourceDraft
          el.focus()
        }
      })
    } else {
      syncFromDom()
      setSourceDraft(editorRef.current?.innerHTML ?? html)
      setSourceMode(true)
    }
    setSelectedImage(null)
  }, [sourceMode, sourceDraft, html, syncFromDom])

  const getBodyHtml = useCallback(() => {
    if (sourceMode) return sourceDraft
    return editorRef.current?.innerHTML ?? html
  }, [sourceMode, sourceDraft, html])

  const buildPrintDocument = useCallback(
    (bodyHtml: string) => {
      const dir = localeDir(locale)
      return `<!DOCTYPE html><html lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><title>MYsNevise</title><style>${PRINT_DOCUMENT_STYLES}</style></head><body>${bodyHtml}</body></html>`
    },
    [locale],
  )

  const printContent = useCallback(() => {
    const bodyHtml = getBodyHtml()
    const docHtml = buildPrintDocument(bodyHtml)

    // srcdoc: بدون document.write و بدون وابستگی به popup
    const iframe = document.createElement('iframe')
    iframe.setAttribute('title', 'print-frame')
    iframe.style.cssText =
      'position:fixed;left:0;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;'
    document.body.appendChild(iframe)

    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      iframe.remove()
    }

    iframe.addEventListener('load', () => {
      const win = iframe.contentWindow
      if (!win) {
        cleanup()
        return
      }
      win.addEventListener('afterprint', cleanup)
      try {
        win.focus()
        win.print()
      } catch {
        cleanup()
        return
      }
      window.setTimeout(cleanup, 60_000)
    })

    iframe.srcdoc = docHtml
  }, [buildPrintDocument, getBodyHtml])

  const exportWord = useCallback(() => {
    const inner = getBodyHtml()
    const wordHtml = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><meta name="ProgId" content="Word.Document"><meta name="Generator" content="MYsNevise"><title>Document</title></head><body dir="rtl">${inner}</body></html>`
    const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mys-document-${Date.now()}.doc`
    a.click()
    URL.revokeObjectURL(url)
  }, [getBodyHtml])

  const exportPdf = useCallback(async () => {
    const inner = getBodyHtml()
    const host = document.createElement('div')
    host.className = 'html-editor__pdf-export'
    host.setAttribute('dir', 'rtl')
    host.style.cssText = [
      'position:fixed',
      'left:-10000px',
      'top:0',
      'width:794px', // ~A4 @ 96dpi
      'padding:24px',
      'box-sizing:border-box',
      'font-size:16px',
      'line-height:1.6',
      'background:#fff',
      'color:#111',
      'direction:rtl',
      'pointer-events:none',
    ].join(';')
    host.innerHTML = inner
    document.body.appendChild(host)

    try {
      // یک فریم برای layout قبل از capture
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])

      const canvas = await html2canvas(host, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: host.scrollWidth,
        windowHeight: host.scrollHeight,
      })

      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 10
      const contentWidth = pageWidth - margin * 2
      const contentHeight = pageHeight - margin * 2

      const imgWidth = contentWidth
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      const imgData = canvas.toDataURL('image/jpeg', 0.95)

      let heightLeft = imgHeight
      let position = margin

      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight)
      heightLeft -= contentHeight

      while (heightLeft > 0) {
        position = margin - (imgHeight - heightLeft)
        pdf.addPage()
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight)
        heightLeft -= contentHeight
      }

      pdf.save(`mys-document-${Date.now()}.pdf`)
    } catch (err) {
      console.error('PDF export failed:', err)
    } finally {
      host.remove()
    }
  }, [getBodyHtml])

  const onEditorInput = useCallback(() => {
    growFormDataTableIfNeeded(editorRef.current)
    syncFromDom()
  }, [syncFromDom])

  const onEditorBlur = useCallback(() => {
    syncFromDom()
  }, [syncFromDom])

  const onSourceKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      setHtml(sourceDraft)
      setSourceMode(false)
    }
  }, [sourceDraft])

  const plain = stripTags(html)
  const words = plain.trim() ? plain.trim().split(/\s+/).length : 0
  const chars = plain.length

  const query = (cmd: string) => {
    try {
      return document.queryCommandState(cmd)
    } catch {
      return false
    }
  }

  return (
    <div className="html-editor" lang={locale} dir={localeDir(locale)}>
      {editorReady && licenseMode === 'free' && (
        <div className="html-editor__free-banner" role="status">
          <span className="html-editor__free-banner-label">حالت رایگان</span>
          <span className="html-editor__free-banner-text">
            اتصال به سرور لایسنس برقرار نشد، لایسنس تأیید نشد یا خطایی رخ داد؛ ادیتور با امکانات پایه در دسترس است.
            {freeBannerHint ? ` (${freeBannerHint})` : ''}
          </span>
        </div>
      )}
      <div
        className="html-editor__frame"
        data-theme={theme}
        data-palette={palette}
        style={customCssVars}
      >
      <div className={`html-editor__shell${isFullscreen ? ' html-editor__shell--fullscreen' : ''}`}>
        <div
          className={`editor-toolbar${editorReady ? '' : ' editor-toolbar--booting'}`}
          role="toolbar"
          aria-label={tt('toolbar')}
          onMouseDownCapture={(e) => {
            if (sourceMode) return
            if (e.target instanceof HTMLSelectElement) saveSelection()
          }}
        >
          <div className="editor-toolbar__group" aria-label="تاریخچه">
            <ToolbarButton
              icon
              label={<Undo2 {...TI} />}
              title={tt('undo')}
              disabled={sourceMode}
              onClick={() => run('undo')}
            />
            <ToolbarButton
              icon
              label={<Redo2 {...TI} />}
              title={tt('redo')}
              disabled={sourceMode}
              onClick={() => run('redo')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group editor-toolbar__group--chrome" aria-label="تم، پالت و زبان">
            <ToolbarButton
              icon
              label={theme === 'dark' ? <Sun {...TI} /> : <Moon {...TI} />}
              title={theme === 'dark' ? tt('themeLight') : tt('themeDark')}
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            />
            <PalettePicker
              palette={palette}
              customColors={customColors}
              onPaletteChange={setPalette}
              onCustomColorsChange={setCustomPaletteColors}
              title={tt('palette')}
              customLabel={tt('paletteCustom')}
              accentLabel={tt('paletteAccent')}
              goldLabel={tt('paletteGold')}
            />
            <LocaleFlagSwitch
              locale={locale}
              onLocaleChange={onLocaleChange}
              title={tt('language')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="رنگ متن">
            <ToolbarButton
              icon
              label={<Type {...TI} />}
              title={tt('textColor')}
              disabled={sourceMode}
              onClick={() => colorForeRef.current?.click()}
            />
            <ToolbarButton
              icon
              label={<Highlighter {...TI} />}
              title={tt('highlightColor')}
              disabled={sourceMode}
              onClick={() => colorBackRef.current?.click()}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="سبک نویسه">
            <ToolbarButton
              icon
              label={<Bold {...TI} />}
              title={tt('bold')}
              active={query('bold')}
              disabled={sourceMode}
              onClick={() => run('bold')}
            />
            <ToolbarButton
              icon
              label={<Italic {...TI} />}
              title={tt('italic')}
              active={query('italic')}
              disabled={sourceMode}
              onClick={() => run('italic')}
            />
            <ToolbarButton
              icon
              label={<Underline {...TI} />}
              title={tt('underline')}
              active={query('underline')}
              disabled={sourceMode}
              onClick={() => run('underline')}
            />
            <ToolbarButton
              icon
              label={<Strikethrough {...TI} />}
              title={tt('strike')}
              active={query('strikeThrough')}
              disabled={sourceMode}
              onClick={() => run('strikeThrough')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="زیرنویس و بالانویس">
            <ToolbarButton
              icon
              label={<Subscript {...TI} />}
              title={tt('subscript')}
              active={query('subscript')}
              disabled={sourceMode}
              onClick={() => run('subscript')}
            />
            <ToolbarButton
              icon
              label={<Superscript {...TI} />}
              title={tt('superscript')}
              active={query('superscript')}
              disabled={sourceMode}
              onClick={() => run('superscript')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="پاراگراف و فاصله خط">
          <select
            key={headingMenuKey}
            className="editor-toolbar__select"
            title={tt('paragraphStyle')}
            disabled={sourceMode}
            defaultValue=""
            onChange={(e) => {
              const v = e.target.value
              if (!v) return
              run('formatBlock', v)
              setHeadingMenuKey((k) => k + 1)
            }}
          >
            <option value="" disabled>
              {tt('headingPlaceholder')}
            </option>
            <option value="p">{tt('paragraph')}</option>
            <option value="h1">{tt('heading1')}</option>
            <option value="h2">{tt('heading2')}</option>
            <option value="h3">{tt('heading3')}</option>
            <option value="pre">{tt('preformatted')}</option>
          </select>
          <select
            className="editor-toolbar__select"
            title={tt('lineHeight')}
            value={String(lineHeight)}
            onChange={(e) => setLineHeight(Number(e.target.value))}
          >
            <option value="1.3">{tt('lineCompact')}</option>
            <option value="1.6">{tt('lineNormal')}</option>
            <option value="2">{tt('lineRelaxed')}</option>
            <option value="2.4">{tt('lineVeryRelaxed')}</option>
          </select>
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="لیست و بلوک">
            <ToolbarButton
              icon
              label={<List {...TI} />}
              title={tt('bulletList')}
              disabled={sourceMode}
              onClick={() => run('insertUnorderedList')}
            />
            <ToolbarButton
              icon
              label={<ListOrdered {...TI} />}
              title={tt('numberedList')}
              disabled={sourceMode}
              onClick={() => run('insertOrderedList')}
            />
            <ToolbarButton
              icon
              label={<Outdent {...TI} />}
              title={tt('outdent')}
              disabled={sourceMode}
              onClick={() => run('outdent')}
            />
            <ToolbarButton
              icon
              label={<Indent {...TI} />}
              title={tt('indent')}
              disabled={sourceMode}
              onClick={() => run('indent')}
            />
            <ToolbarButton
              icon
              label={<span className="editor-toolbar__glyph-quote">„</span>}
              title={tt('blockquote')}
              disabled={sourceMode}
              onClick={() => run('formatBlock', 'blockquote')}
            />
            <ToolbarButton
              icon
              label={<Minus {...TI} />}
              title={tt('hr')}
              disabled={sourceMode}
              onClick={() => run('insertHorizontalRule')}
            />
            <ToolbarButton
              icon
              label={<Bookmark {...TI} />}
              title={tt('footnote')}
              onClick={() => {
                setFootnoteBody('')
                setFootnoteDialogOpen(true)
              }}
            />
            <ToolbarButton
              icon
              label={<Paintbrush {...TI} />}
              title={tt('formatPainter')}
              disabled={sourceMode}
              active={formatPaintCopied}
              onClick={handleFormatPainter}
            />
            <ToolbarButton
              icon
              label={<SquareSplitHorizontal {...TI} />}
              title={tt('pageBreak')}
              disabled={sourceMode}
              onClick={() =>
                insertHtml(
                  '<div class="html-editor__page-break" contenteditable="false" data-page-break="1"><span class="html-editor__page-break-label">Page break</span></div><p><br></p>',
                )
              }
            />
            <ToolbarButton
              icon
              label={<Code2 {...TI} />}
              title={tt('codeBlock')}
              onClick={() => {
                const selectionText = sourceMode ? '' : (window.getSelection?.()?.toString() ?? '')
                const code = (selectionText || '').trim()
                insertHtml(`<pre><code>${escapeHtml(code || 'کد...')}</code></pre>`)
              }}
            />
            <ToolbarButton
              icon
              label={<ListChecks {...TI} />}
              title={tt('todoList')}
              onClick={() => {
                insertHtml(`<ul class="html-editor__todo"><li>☐ مورد ۱</li><li>☐ مورد ۲</li></ul>`)
              }}
            />
            <ToolbarButton
              icon
              label={<Table {...TI} />}
              title={tt('table')}
              onClick={openTableDialog}
            />
            <ToolbarButton
              icon
              label={<TextCursorInput {...TI} />}
              title={tt('formData')}
              onClick={() => {
                const field = escapeHtml(tt('formDataField'))
                const value = escapeHtml(tt('formDataValue'))
                insertHtml(
                  `<table class="html-editor__table html-editor__form-data"><thead><tr><th>${field}</th><th>${value}</th></tr></thead><tbody><tr><td><br></td><td><br></td></tr></tbody></table>`,
                )
              }}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="ایموجی، زمان و نماد">
            <ToolbarButton
              icon
              label={<Smile {...TI} />}
              title={tt('emoji')}
              onClick={() => openGlyphPicker('emoji')}
            />
            <ToolbarButton
              icon
              label={<Brackets {...TI} />}
              title={tt('symbols')}
              onClick={() => openGlyphPicker('symbol')}
            />
            <ToolbarButton
              icon
              label={<Calendar {...TI} />}
              title={tt('insertDate')}
              onClick={() => {
                const t = new Intl.DateTimeFormat(undefined, {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                }).format(new Date())
                insertText(t)
              }}
            />
            <ToolbarButton
              icon
              label={<Clock {...TI} />}
              title={tt('insertTime')}
              onClick={() => {
                const t = new Intl.DateTimeFormat(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date())
                insertText(t)
              }}
            />
            <ToolbarButton
              icon
              label={<CalendarClock {...TI} />}
              title={tt('insertDateTime')}
              onClick={() => {
                const t = new Intl.DateTimeFormat(undefined, {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date())
                insertText(t)
              }}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label={tt('iranTools')}>
            <ToolbarButton
              icon
              label={
                <span className="editor-toolbar__jalali-icon">
                  <Calendar {...TI} />
                  <span className="editor-toolbar__jalali-mark" aria-hidden>
                    ج
                  </span>
                </span>
              }
              title={tt('insertJalaliDate')}
              onClick={() => insertText(formatJalaliDate())}
            />
            <ToolbarButton
              icon
              label={
                <span className="editor-toolbar__jalali-icon">
                  <CalendarClock {...TI} />
                  <span className="editor-toolbar__jalali-mark" aria-hidden>
                    ج
                  </span>
                </span>
              }
              title={tt('insertJalaliDateTime')}
              onClick={() => insertText(formatJalaliDateTime())}
            />
            <ToolbarButton
              icon
              label={
                <span className="editor-toolbar__jalali-icon">
                  <CalendarDays {...TI} />
                  <span className="editor-toolbar__jalali-mark" aria-hidden>
                    ج
                  </span>
                </span>
              }
              title={tt('insertJalaliDateLong')}
              onClick={() => insertText(formatJalaliDateLong())}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="پیوند و رسانه">
            <ToolbarButton
              icon
              label={<Link {...TI} />}
              title={tt('link')}
              disabled={sourceMode}
              onClick={openLinkDialog}
            />
            <ToolbarButton
              icon
              label={<Unlink {...TI} />}
              title={tt('unlink')}
              disabled={sourceMode}
              onClick={() => run('unlink')}
            />
            <ToolbarButton
              icon
              label={<Image {...TI} />}
              title={tt('imageUrl')}
              onClick={() => {
                const url = window.prompt('آدرس عکس:', 'https://')
                if (!url) return
                insertHtml(
                  `<img class="${defaultImageClassName()}" src="${escapeHtml(url)}" alt="" />`,
                )
              }}
            />
            <ToolbarButton
              icon
              label={<ImagePlus {...TI} />}
              title={tt('imageFile')}
              onClick={() => filePickerRef.current?.click()}
            />
            <ToolbarButton
              icon
              label={<Clapperboard {...TI} />}
              title={tt('media')}
              onClick={() => {
                setMediaKind('video')
                setMediaUrl('')
                setMediaDialogOpen(true)
              }}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="تراز">
            <ToolbarButton
              icon
              label={<AlignLeft {...TI} />}
              title={tt('alignLeft')}
              disabled={sourceMode}
              onClick={() => run('justifyLeft')}
            />
            <ToolbarButton
              icon
              label={<AlignCenter {...TI} />}
              title={tt('alignCenter')}
              disabled={sourceMode}
              onClick={() => run('justifyCenter')}
            />
            <ToolbarButton
              icon
              label={<AlignRight {...TI} />}
              title={tt('alignRight')}
              disabled={sourceMode}
              onClick={() => run('justifyRight')}
            />
            <ToolbarButton
              icon
              label={<AlignJustify {...TI} />}
              title={tt('alignJustify')}
              disabled={sourceMode}
              onClick={() => run('justifyFull')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="جهت نوشتار">
            <ToolbarButton
              icon
              label={<ArrowRightToLine {...TI} />}
              title={tt('dirRtl')}
              disabled={sourceMode}
              onClick={() => applyDirectionToSelection('rtl')}
            />
            <ToolbarButton
              icon
              label={<ArrowLeftToLine {...TI} />}
              title={tt('dirLtr')}
              disabled={sourceMode}
              onClick={() => applyDirectionToSelection('ltr')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="نمایش">
            <ToolbarButton
              icon
              label={<WrapText {...TI} />}
              title={wordWrap ? tt('wordWrapOff') : tt('wordWrapOn')}
              active={wordWrap}
              onClick={() => setWordWrap((v) => !v)}
            />
            <ToolbarButton
              icon
              label={isFullscreen ? <Minimize2 {...TI} /> : <Maximize2 {...TI} />}
              title={isFullscreen ? tt('exitFullscreen') : tt('fullscreen')}
              active={isFullscreen}
              onClick={() => setIsFullscreen((v) => !v)}
            />
            <ToolbarButton
              icon
              label={<SpellCheck {...TI} />}
              title={spellCheckEnabled ? tt('spellcheckOff') : tt('spellcheckOn')}
              active={spellCheckEnabled}
              onClick={() => setSpellCheckEnabled((v) => !v)}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="پاکسازی">
            <ToolbarButton
              icon
              label={<RemoveFormatting {...TI} />}
              title={tt('removeFormat')}
              disabled={sourceMode}
              onClick={() => run('removeFormat')}
            />
          </div>
          <ToolbarDivider />
          <div className="editor-toolbar__group" aria-label="خروجی و چاپ">
            <ToolbarButton
              icon
              label={<FileDown {...TI} />}
              title={tt('downloadPdf')}
              onClick={() => {
                void exportPdf()
              }}
            />
            <ToolbarButton
              icon
              label={<FileText {...TI} />}
              title={tt('downloadWord')}
              onClick={exportWord}
            />
            <ToolbarButton
              icon
              label={<Printer {...TI} />}
              title={tt('print')}
              onClick={printContent}
            />
          </div>
        </div>

        {sourceMode ? (
          <textarea
            ref={sourceRef}
            className={`html-editor__source${wordWrap ? '' : ' html-editor__source--nowrap'}`}
            dir="ltr"
            wrap={wordWrap ? 'soft' : 'off'}
            spellCheck={spellCheckEnabled}
            style={{ lineHeight }}
            value={sourceDraft}
            onChange={(e) => setSourceDraft(e.target.value)}
            onKeyDown={onSourceKeyDown}
            aria-label="سورس HTML"
          />
        ) : (
          <div className="html-editor__body">
            <div
              ref={editorRef}
              className={`html-editor__content${wordWrap ? '' : ' html-editor__content--nowrap'}`}
              contentEditable={editorReady}
              suppressContentEditableWarning
              spellCheck={spellCheckEnabled}
              style={{ lineHeight }}
              role="textbox"
              aria-multiline
              aria-busy={bootStatus === 'loading'}
              aria-label="محتوای ویرایشگر"
              onInput={onEditorInput}
              onBlur={onEditorBlur}
              onKeyUp={() => {
                saveSelection()
                refresh()
              }}
              onMouseUp={() => {
                saveSelection()
                refresh()
              }}
              onMouseDown={(e) => {
                if (e.button === 2) return
                const img = findEditorImage(e.target)
                if (img && editorRef.current?.contains(img)) {
                  setSelectedImage(img)
                  return
                }
                setSelectedImage(null)
                setImageMenu(null)
              }}
              onContextMenu={(e) => {
                const img = findEditorImage(e.target)
                if (!img || !editorRef.current?.contains(img)) return
                e.preventDefault()
                setSelectedImage(img)
                setImageMenu({ image: img, x: e.clientX, y: e.clientY })
              }}
            />
            <div
              ref={imageResizeLayerRef}
              className="html-editor__img-resize-layer"
              aria-hidden
            >
              {selectedImage && !sourceMode && (
                <ImageResizeOverlay
                  key={`${selectedImage.src}-${imageLayoutTick}`}
                  image={selectedImage}
                  layerRef={imageResizeLayerRef}
                  onChange={syncFromDom}
                  onDeselect={clearSelectedImage}
                />
              )}
            </div>
          </div>
        )}

        <footer className="html-editor__footer">
          <button
            type="button"
            className="html-editor__footer-source"
            title={sourceMode ? tt('visualEdit') : tt('editHtml')}
            disabled={!editorReady}
            onClick={toggleSource}
          >
            <CodeXml {...TI} />
            <span>{sourceMode ? tt('visualEditLabel') : tt('sourceHtmlLabel')}</span>
          </button>
          {bootStatus === 'loading' ? (
            <span
              className="html-editor__footer-boot"
              role="status"
              aria-live="polite"
              aria-label={CONNECTION_LOADING_MESSAGE[locale]}
              title={CONNECTION_LOADING_MESSAGE[locale]}
            >
              <LoaderCircle size={15} strokeWidth={2.2} className="html-editor__footer-boot-spin" />
            </span>
          ) : bootStatus === 'error' ? (
            <span className="html-editor__footer-boot html-editor__footer-boot--error" role="alert">
              <WifiOff size={14} strokeWidth={2} />
              <span className="html-editor__footer-boot-text">
                {CONNECTION_ERROR_MESSAGE[locale]}
              </span>
            </span>
          ) : (
            <span className="html-editor__footer-meta">
              {words} واژه · {chars} نویسه (بدون تگ)
            </span>
          )}
        </footer>
      </div>

      {imageMenu && !sourceMode && (
        <ImageContextMenu
          state={imageMenu}
          onClose={() => setImageMenu(null)}
          onChange={() => {
            syncFromDom()
            setImageLayoutTick((n) => n + 1)
            setSelectedImage((img) => (img && img.isConnected ? img : null))
          }}
        />
      )}

      <input
        ref={colorForeRef}
        type="color"
        className="html-editor__color-input"
        aria-hidden
        tabIndex={-1}
        onMouseDown={saveSelection}
        onChange={(e) => {
          applyTextColor(e.target.value)
        }}
      />
      <input
        ref={colorBackRef}
        type="color"
        className="html-editor__color-input"
        aria-hidden
        tabIndex={-1}
        onMouseDown={saveSelection}
        onChange={(e) => {
          applyHighlightColor(e.target.value)
        }}
      />

      <input
        ref={filePickerRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const r = new FileReader()
          r.onload = () => {
            const src = String(r.result || '')
            if (!src) return
            insertHtml(
              `<img class="${defaultImageClassName()}" src="${escapeHtml(src)}" alt="${escapeHtml(file.name)}" />`,
            )
          }
          r.readAsDataURL(file)
          e.currentTarget.value = ''
        }}
      />

      {(linkDialogOpen ||
        tableDialogOpen ||
        mediaDialogOpen ||
        glyphPickerOpen ||
        footnoteDialogOpen) && (
        <div
          className="html-editor__modal-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setLinkDialogOpen(false)
              setTableDialogOpen(false)
              setMediaDialogOpen(false)
              setGlyphPickerOpen(false)
              setFootnoteDialogOpen(false)
            }
          }}
        >
          {linkDialogOpen && (
            <div className="html-editor__modal" role="dialog" aria-modal="true" aria-label="پیوند">
              <div className="html-editor__modal-title">ایجاد پیوند</div>
              <label className="html-editor__modal-field">
                <span>کپشن</span>
                <input value={linkCaption} onChange={(e) => setLinkCaption(e.target.value)} />
              </label>
              <label className="html-editor__modal-field">
                <span>لینک</span>
                <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
              </label>
              <div className="html-editor__modal-actions">
                <button type="button" className="editor-toolbar__btn" onClick={() => setLinkDialogOpen(false)}>
                  انصراف
                </button>
                <button
                  type="button"
                  className="editor-toolbar__btn editor-toolbar__btn--active"
                  onClick={confirmLinkDialog}
                >
                  درج
                </button>
              </div>
            </div>
          )}

          {footnoteDialogOpen && (
            <div className="html-editor__modal" role="dialog" aria-modal="true" aria-label="پانوشت">
              <div className="html-editor__modal-title">پانوشت (Footnote)</div>
              <label className="html-editor__modal-field">
                <span>متن پانوشت</span>
                <textarea
                  rows={4}
                  className="html-editor__modal-textarea"
                  value={footnoteBody}
                  onChange={(e) => setFootnoteBody(e.target.value)}
                  placeholder="متن ارجاع در انتهای مطلب قرار می‌گیرد."
                />
              </label>
              <div className="html-editor__modal-actions">
                <button type="button" className="editor-toolbar__btn" onClick={() => setFootnoteDialogOpen(false)}>
                  انصراف
                </button>
                <button
                  type="button"
                  className="editor-toolbar__btn editor-toolbar__btn--active"
                  onClick={confirmFootnoteDialog}
                >
                  درج پانوشت
                </button>
              </div>
            </div>
          )}

          {tableDialogOpen && (
            <div className="html-editor__modal" role="dialog" aria-modal="true" aria-label="جدول">
              <div className="html-editor__modal-title">درج جدول</div>
              <label className="html-editor__modal-field">
                <span>سطر</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableRows}
                  onChange={(e) => setTableRows(Number(e.target.value))}
                />
              </label>
              <label className="html-editor__modal-field">
                <span>ستون</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={tableCols}
                  onChange={(e) => setTableCols(Number(e.target.value))}
                />
              </label>
              <label className="html-editor__modal-field">
                <span>ضخامت بردر</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tableBorderWidth}
                  onChange={(e) => setTableBorderWidth(Number(e.target.value))}
                />
              </label>
              <label className="html-editor__modal-field">
                <span>رنگ بردر</span>
                <input
                  type="color"
                  value={tableBorderColor}
                  onChange={(e) => setTableBorderColor(e.target.value)}
                />
              </label>
              <div className="html-editor__modal-actions">
                <button type="button" className="editor-toolbar__btn" onClick={() => setTableDialogOpen(false)}>
                  انصراف
                </button>
                <button
                  type="button"
                  className="editor-toolbar__btn editor-toolbar__btn--active"
                  onClick={confirmTableDialog}
                >
                  درج
                </button>
              </div>
            </div>
          )}

          {mediaDialogOpen && (
            <div className="html-editor__modal" role="dialog" aria-modal="true" aria-label="مدیا">
              <div className="html-editor__modal-title">Insert Media</div>
              <label className="html-editor__modal-field">
                <span>نوع</span>
                <select value={mediaKind} onChange={(e) => setMediaKind(e.target.value as 'video' | 'audio')}>
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                </select>
              </label>
              <label className="html-editor__modal-field">
                <span>URL</span>
                <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="https://..." />
              </label>
              <div className="html-editor__modal-actions">
                <button type="button" className="editor-toolbar__btn" onClick={() => setMediaDialogOpen(false)}>
                  انصراف
                </button>
                <button
                  type="button"
                  className="editor-toolbar__btn editor-toolbar__btn--active"
                  onClick={confirmMediaDialog}
                >
                  درج
                </button>
              </div>
            </div>
          )}

          {glyphPickerOpen && (
            <div
              className="html-editor__modal html-editor__modal--glyph-picker"
              role="dialog"
              aria-modal="true"
              aria-label="ایموجی و نماد"
            >
              <div className="html-editor__modal-title">ایموجی و نماد</div>
              <div className="html-editor__glyph-tabs" role="tablist" aria-label="نوع">
                <button
                  type="button"
                  role="tab"
                  aria-selected={glyphPickerTab === 'emoji'}
                  className={`html-editor__glyph-tab${glyphPickerTab === 'emoji' ? ' html-editor__glyph-tab--active' : ''}`}
                  onClick={() => {
                    setEmojiLimit(500)
                    setGlyphPickerTab('emoji')
                  }}
                >
                  ایموجی
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={glyphPickerTab === 'symbol'}
                  className={`html-editor__glyph-tab${glyphPickerTab === 'symbol' ? ' html-editor__glyph-tab--active' : ''}`}
                  onClick={() => setGlyphPickerTab('symbol')}
                >
                  نماد
                </button>
              </div>
              <label className="html-editor__modal-field">
                <span>جستجو</span>
                <input
                  value={glyphPickerTab === 'emoji' ? emojiQuery : symbolQuery}
                  onChange={(e) => {
                    const v = e.target.value
                    if (glyphPickerTab === 'emoji') {
                      setEmojiQuery(v)
                      setEmojiLimit(500)
                    } else {
                      setSymbolQuery(v)
                    }
                  }}
                  placeholder={glyphPickerTab === 'emoji' ? 'مثلاً 😀 یا 🇮🇷' : 'مثلاً → یا ±'}
                />
              </label>
              <div
                ref={glyphPickerScrollRef}
                className="html-editor__picker-scroll"
                onScroll={onGlyphPickerScroll}
              >
                <div className="html-editor__picker-grid">
                  {glyphPickerTab === 'emoji'
                    ? emojiFiltered.slice(0, emojiLimit).map((e, i) => (
                        <button
                          key={`${e}-${i}`}
                          type="button"
                          className="html-editor__picker-item"
                          onClick={() => {
                            insertText(e)
                            setGlyphPickerOpen(false)
                          }}
                        >
                          {e}
                        </button>
                      ))
                    : symbolFiltered.map((s, i) => (
                        <button
                          key={`${s}-${i}`}
                          type="button"
                          className="html-editor__picker-item"
                          onClick={() => {
                            insertText(s)
                            setGlyphPickerOpen(false)
                          }}
                        >
                          {s}
                        </button>
                      ))}
                </div>
              </div>
              {glyphPickerTab === 'emoji' && emojiLimit < emojiFiltered.length && (
                <div className="html-editor__modal-actions">
                  <button
                    type="button"
                    className="editor-toolbar__btn"
                    onClick={() =>
                      setEmojiLimit((n) => Math.min(n + 500, emojiFiltered.length))
                    }
                  >
                    بیشتر
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  )
}

export type HtmlEditorProps = {
  /**
   * کلید API هدر `X-Html-Editor-Api-Key`.
   * اگر خالی باشد، مقدار پیش‌فرض `ALI-WAS-RIGHT-AND-HE-STILL-IS` ارسال می‌شود.
   */
  apiKey?: string
  /** همراه با `licenseValidateUrl`؛ در هر بار لود برای سرور ارسال می‌شود */
  licenseKey?: string
  /** آدرس POST؛ بدنهٔ `{ licenseKey, siteUrl }`. اگر خالی باشد، ادیتور بدون چک لایسنس لود می‌شود */
  licenseValidateUrl?: string
  /** پیش‌فرض: `window.location.origin` (فقط برای لایسنس؛ تلمتری همیشه URL صفحه را می‌فرستد) */
  siteUrl?: string
  /** زبان UI پیام‌ها و انتخابگر نوار ابزار */
  locale?: EditorLocale
  /** وقتی کاربر زبان را عوض می‌کند */
  onLocaleChange?: (locale: EditorLocale) => void
  /** پالت / قالب رنگ کنترل‌شده (`firoozeh` | `lapis` | `ruby` | `saffron` | `emerald` | `classic` | `custom`) */
  palette?: ColorPaletteId
  /** پالت اولیه؛ پیش‌فرض فیروزه‌ای (یا مقدار ذخیره‌شده در localStorage) */
  defaultPalette?: ColorPaletteId
  /** وقتی کاربر پالت را عوض می‌کند */
  onPaletteChange?: (palette: ColorPaletteId) => void
  /** رنگ‌های قالب سفارشی وقتی `palette="custom"` است */
  customPalette?: CustomPaletteColors
  /** رنگ‌های اولیهٔ قالب سفارشی در حالت کنترل‌نشده */
  defaultCustomPalette?: CustomPaletteColors
  /** وقتی کاربر رنگ قالب سفارشی را عوض می‌کند */
  onCustomPaletteChange?: (colors: CustomPaletteColors) => void
}

export function HtmlEditor(props: HtmlEditorProps = {}) {
  return <HtmlEditorBoot {...props} />
}

function HtmlEditorBoot(props: HtmlEditorProps) {
  const apiKey = resolveHtmlEditorApiKey(props.apiKey)
  const localeProp = props.locale
  const onLocaleChangeProp = props.onLocaleChange
  const [localeInternal, setLocaleInternal] = useState<EditorLocale>(() =>
    localeProp && isEditorLocale(localeProp) ? localeProp : readStoredLocale(),
  )
  const locale = localeProp ?? localeInternal

  const setLocale = useCallback(
    (next: EditorLocale) => {
      if (!isEditorLocale(next)) return
      if (localeProp === undefined) {
        setLocaleInternal(next)
        persistLocale(next)
      }
      onLocaleChangeProp?.(next)
    },
    [localeProp, onLocaleChangeProp],
  )

  const [telemetry, setTelemetry] = useState<EditorBootStatus>('loading')
  const [licenseStatus, setLicenseStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [licenseMode, setLicenseMode] = useState<'full' | 'free'>('full')
  const [freeBannerHint, setFreeBannerHint] = useState<string | undefined>()

  const licenseUrl = props.licenseValidateUrl?.trim() ?? ''
  const licenseKey = props.licenseKey?.trim() ?? ''
  const needsLicense = Boolean(licenseUrl && licenseKey)

  useEffect(() => {
    const ac = new AbortController()
    reportTelemetryLoad({
      apiKey,
      siteUrl: currentPageUrl(),
      signal: ac.signal,
    }).then((r) => {
      if (ac.signal.aborted) return
      setTelemetry(r.ok ? 'ok' : 'error')
    })
    return () => ac.abort()
  }, [apiKey])

  useEffect(() => {
    if (telemetry !== 'ok') return

    if (!licenseUrl) {
      setLicenseStatus('done')
      setLicenseMode('full')
      setFreeBannerHint(undefined)
      return
    }

    if (!licenseKey) {
      setLicenseStatus('done')
      setLicenseMode('free')
      setFreeBannerHint('کلید لایسنس وارد نشده است.')
      return
    }

    const ac = new AbortController()
    setLicenseStatus('loading')
    const siteUrl =
      props.siteUrl ?? (typeof window !== 'undefined' ? window.location.origin : '')

    validateLicense({
      licenseKey,
      siteUrl,
      validateUrl: licenseUrl,
      signal: ac.signal,
    })
      .then((r) => {
        if (ac.signal.aborted) return
        setLicenseStatus('done')
        if (r.ok) {
          setLicenseMode('full')
          setFreeBannerHint(undefined)
        } else {
          setLicenseMode('free')
          setFreeBannerHint(r.message)
        }
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return
        setLicenseStatus('done')
        setLicenseMode('free')
        setFreeBannerHint(e instanceof Error ? e.message : undefined)
      })

    return () => ac.abort()
  }, [telemetry, licenseUrl, licenseKey, props.siteUrl])

  const bootStatus: EditorBootStatus =
    telemetry === 'error'
      ? 'error'
      : telemetry === 'loading' || (needsLicense && licenseStatus !== 'done')
        ? 'loading'
        : 'ok'

  return (
    <HtmlEditorCore
      bootStatus={bootStatus}
      licenseMode={bootStatus === 'ok' ? licenseMode : 'full'}
      freeBannerHint={bootStatus === 'ok' ? freeBannerHint : undefined}
      palette={props.palette}
      defaultPalette={props.defaultPalette}
      onPaletteChange={props.onPaletteChange}
      customPalette={props.customPalette}
      defaultCustomPalette={props.defaultCustomPalette}
      onCustomPaletteChange={props.onCustomPaletteChange}
      locale={locale}
      onLocaleChange={setLocale}
    />
  )
}

