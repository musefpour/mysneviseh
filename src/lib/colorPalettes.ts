/** شناسه‌های پالت آماده — علاوه بر این‌ها حالت `custom` با رنگ‌های کاربر وجود دارد */
export const COLOR_PALETTE_IDS = [
  'firoozeh',
  'lapis',
  'ruby',
  'saffron',
  'emerald',
  'classic',
] as const

export type PresetColorPaletteId = (typeof COLOR_PALETTE_IDS)[number]

export type ColorPaletteId = PresetColorPaletteId | 'custom'

export type ColorPaletteMeta = {
  id: PresetColorPaletteId
  /** برچسب فارسی در UI */
  label: string
  /** رنگ‌های نمونه برای سواچ در منو */
  swatches: [string, string, string]
}

export type CustomPaletteColors = {
  accent: string
  gold: string
}

type Rgb = [number, number, number]

export const COLOR_PALETTES: readonly ColorPaletteMeta[] = [
  {
    id: 'firoozeh',
    label: 'فیروزه‌ای',
    swatches: ['#0d9488', '#b8973a', '#e4f2ee'],
  },
  {
    id: 'lapis',
    label: 'لاجوردی',
    swatches: ['#1d4ed8', '#c9a227', '#e8eef8'],
  },
  {
    id: 'ruby',
    label: 'یاقوتی',
    swatches: ['#be123c', '#b8973a', '#f8e8ec'],
  },
  {
    id: 'saffron',
    label: 'زعفرانی',
    swatches: ['#c2410c', '#d4a017', '#faf3e8'],
  },
  {
    id: 'emerald',
    label: 'زمردی',
    swatches: ['#047857', '#a78b3c', '#e6f3ee'],
  },
  {
    id: 'classic',
    label: 'کلاسیک',
    swatches: ['#475569', '#94a3b8', '#f1f5f9'],
  },
] as const

export const DEFAULT_COLOR_PALETTE: ColorPaletteId = 'firoozeh'

export const DEFAULT_CUSTOM_PALETTE: CustomPaletteColors = {
  accent: '#0d9488',
  gold: '#b8973a',
}

export const PALETTE_STORAGE_KEY = 'mysnevise-palette'

export const CUSTOM_PALETTE_STORAGE_KEY = 'mysnevise-palette-custom'

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function parseHex(hex: string): Rgb {
  let h = hex.replace('#', '').trim()
  if (h.length === 3) h = `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [13, 148, 136]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function hexFromRgb(rgb: Rgb): string {
  return `#${rgb.map((c) => clampByte(c).toString(16).padStart(2, '0')).join('')}`
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function rgba(rgb: Rgb, alpha: number): string {
  return `rgba(${clampByte(rgb[0])}, ${clampByte(rgb[1])}, ${clampByte(rgb[2])}, ${alpha})`
}

export function toInputHex(hex: string): string {
  return hexFromRgb(parseHex(hex))
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
}

export function isColorPaletteId(value: unknown): value is ColorPaletteId {
  return (
    value === 'custom' ||
    (typeof value === 'string' && (COLOR_PALETTE_IDS as readonly string[]).includes(value))
  )
}

export function readStoredPalette(fallback: ColorPaletteId = DEFAULT_COLOR_PALETTE): ColorPaletteId {
  if (typeof window === 'undefined') return fallback
  const saved = localStorage.getItem(PALETTE_STORAGE_KEY)
  return isColorPaletteId(saved) ? saved : fallback
}

export function readStoredCustomPalette(
  fallback: CustomPaletteColors = DEFAULT_CUSTOM_PALETTE,
): CustomPaletteColors {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(CUSTOM_PALETTE_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<CustomPaletteColors>
    const accent = isHexColor(parsed.accent) ? toInputHex(parsed.accent) : fallback.accent
    const gold = isHexColor(parsed.gold) ? toInputHex(parsed.gold) : fallback.gold
    return { accent, gold }
  } catch {
    return fallback
  }
}

export function persistCustomPalette(colors: CustomPaletteColors) {
  if (typeof window === 'undefined') return
  localStorage.setItem(
    CUSTOM_PALETTE_STORAGE_KEY,
    JSON.stringify({ accent: toInputHex(colors.accent), gold: toInputHex(colors.gold) }),
  )
}

export function resolvePaletteColors(
  palette: ColorPaletteId,
  custom: CustomPaletteColors = DEFAULT_CUSTOM_PALETTE,
): { accent: string; gold: string } {
  if (palette === 'custom') {
    return { accent: toInputHex(custom.accent), gold: toInputHex(custom.gold) }
  }
  const meta = COLOR_PALETTES.find((p) => p.id === palette)
  return {
    accent: meta?.swatches[0] ?? DEFAULT_CUSTOM_PALETTE.accent,
    gold: meta?.swatches[1] ?? DEFAULT_CUSTOM_PALETTE.gold,
  }
}

export function customPaletteSwatches(colors: CustomPaletteColors): [string, string, string] {
  const accent = parseHex(colors.accent)
  return [toInputHex(colors.accent), toInputHex(colors.gold), hexFromRgb(mix([255, 255, 255], accent, 0.14))]
}

export function customPaletteCssVars(
  colors: CustomPaletteColors,
  theme: 'light' | 'dark',
): Record<string, string> {
  const white: Rgb = [255, 255, 255]
  const black: Rgb = [0, 0, 0]
  const accent = parseHex(colors.accent)
  const gold = parseHex(colors.gold)

  if (theme === 'dark') {
    const accentLite = mix(accent, white, 0.38)
    const goldLite = mix(gold, white, 0.28)
    const bg = mix(black, accent, 0.14)
    const textH = mix(white, accent, 0.14)
    return {
      '--ed-text': hexFromRgb(mix(white, accent, 0.42)),
      '--ed-text-h': hexFromRgb(textH),
      '--ed-bg': hexFromRgb(bg),
      '--ed-border': hexFromRgb(mix(black, accent, 0.34)),
      '--ed-code-bg': hexFromRgb(mix(black, accent, 0.22)),
      '--ed-accent': hexFromRgb(accentLite),
      '--ed-accent-bg': rgba(accentLite, 0.14),
      '--ed-accent-border': rgba(accentLite, 0.45),
      '--ed-gold': hexFromRgb(goldLite),
      '--ed-gold-soft': rgba(goldLite, 0.18),
      '--ed-shadow': `${rgba(black, 0.45)} 0 14px 32px -6px, ${rgba(accentLite, 0.08)} 0 0 24px -4px`,
    }
  }

  const textH = mix(black, accent, 0.28)
  return {
    '--ed-text': hexFromRgb(mix(mix(black, accent, 0.5), [70, 88, 84], 0.35)),
    '--ed-text-h': hexFromRgb(textH),
    '--ed-bg': hexFromRgb(mix(white, accent, 0.035)),
    '--ed-border': hexFromRgb(mix(white, accent, 0.3)),
    '--ed-code-bg': hexFromRgb(mix(white, accent, 0.14)),
    '--ed-accent': hexFromRgb(accent),
    '--ed-accent-bg': rgba(accent, 0.12),
    '--ed-accent-border': rgba(accent, 0.45),
    '--ed-gold': hexFromRgb(gold),
    '--ed-gold-soft': rgba(gold, 0.2),
    '--ed-shadow': `${rgba(textH, 0.1)} 0 14px 32px -8px, ${rgba(accent, 0.1)} 0 6px 16px -4px`,
  }
}
