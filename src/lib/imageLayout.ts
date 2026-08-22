/** حالت‌های چینش متن دور عکس (شبیه Word) */
export const IMAGE_WRAP_MODES = [
  'inline',
  'square',
  'tight',
  'through',
  'top-bottom',
  'behind',
  'front',
] as const

export type ImageWrapMode = (typeof IMAGE_WRAP_MODES)[number]

export const IMAGE_ALIGN_MODES = ['right', 'center', 'left'] as const
export type ImageAlignMode = (typeof IMAGE_ALIGN_MODES)[number]

export const IMAGE_EFFECTS = [
  'none',
  'shadow',
  'soft-shadow',
  'border',
  'gold-frame',
  'rounded',
  'circle',
  'fade',
  'grayscale',
  'sepia',
] as const

export type ImageEffect = (typeof IMAGE_EFFECTS)[number]

const WRAP_CLASS_PREFIX = 'html-editor__image--wrap-'
const ALIGN_CLASS_PREFIX = 'html-editor__image--align-'
const EFFECT_CLASS_PREFIX = 'html-editor__image--fx-'

export const IMAGE_WRAP_OPTIONS: ReadonlyArray<{
  id: ImageWrapMode
  label: string
  en: string
  hint: string
}> = [
  { id: 'inline', label: 'هم‌خط با متن', en: 'In line with text', hint: 'عکس مثل یک نویسه در جریان متن' },
  { id: 'square', label: 'مربع', en: 'Square', hint: 'متن در قاب مربعی دور عکس می‌پیچد' },
  { id: 'tight', label: 'فشرده', en: 'Tight', hint: 'متن نزدیک‌تر به لبه‌های عکس می‌پیچد' },
  { id: 'through', label: 'عبور از میان', en: 'Through', hint: 'متن از فضای اطراف شکل عبور می‌کند' },
  { id: 'top-bottom', label: 'بالا و پایین', en: 'Top and bottom', hint: 'متن فقط بالا و پایین عکس' },
  { id: 'behind', label: 'پشت متن', en: 'Behind text', hint: 'عکس زیر متن قرار می‌گیرد' },
  { id: 'front', label: 'روی متن', en: 'In front of text', hint: 'عکس روی متن قرار می‌گیرد' },
]

export const IMAGE_ALIGN_OPTIONS: ReadonlyArray<{
  id: ImageAlignMode
  label: string
}> = [
  { id: 'right', label: 'راست' },
  { id: 'center', label: 'وسط' },
  { id: 'left', label: 'چپ' },
]

export const IMAGE_EFFECT_OPTIONS: ReadonlyArray<{
  id: ImageEffect
  label: string
}> = [
  { id: 'none', label: 'بدون افکت' },
  { id: 'shadow', label: 'سایه' },
  { id: 'soft-shadow', label: 'سایه نرم' },
  { id: 'border', label: 'حاشیه' },
  { id: 'gold-frame', label: 'قاب طلایی' },
  { id: 'rounded', label: 'گوشه‌گرد' },
  { id: 'circle', label: 'دایره‌ای' },
  { id: 'fade', label: 'محو ملایم' },
  { id: 'grayscale', label: 'سیاه‌وسفید' },
  { id: 'sepia', label: 'سپیا' },
]

function stripPrefixedClasses(el: Element, prefix: string) {
  ;[...el.classList].forEach((c) => {
    if (c.startsWith(prefix)) el.classList.remove(c)
  })
}

function readPrefixedClass<T extends string>(
  el: Element,
  prefix: string,
  allowed: readonly T[],
  fallback: T,
): T {
  for (const c of el.classList) {
    if (!c.startsWith(prefix)) continue
    const id = c.slice(prefix.length) as T
    if ((allowed as readonly string[]).includes(id)) return id
  }
  return fallback
}

export function getImageLayout(img: HTMLImageElement): {
  wrap: ImageWrapMode
  align: ImageAlignMode
  effect: ImageEffect
} {
  return {
    wrap: readPrefixedClass(img, WRAP_CLASS_PREFIX, IMAGE_WRAP_MODES, 'square'),
    align: readPrefixedClass(img, ALIGN_CLASS_PREFIX, IMAGE_ALIGN_MODES, 'right'),
    effect: readPrefixedClass(img, EFFECT_CLASS_PREFIX, IMAGE_EFFECTS, 'none'),
  }
}

export function applyImageWrap(img: HTMLImageElement, wrap: ImageWrapMode) {
  if (!img.classList.contains('html-editor__image')) {
    img.classList.add('html-editor__image')
  }
  stripPrefixedClasses(img, WRAP_CLASS_PREFIX)
  img.classList.add(`${WRAP_CLASS_PREFIX}${wrap}`)
  img.dataset.wrap = wrap

  // پشت/روی متن: موقعیت فعلی را برای absolute نگه دار
  if (wrap === 'behind' || wrap === 'front') {
    ensureAbsolutePlacement(img)
  } else {
    clearAbsolutePlacement(img)
  }
}

export function applyImageAlign(img: HTMLImageElement, align: ImageAlignMode) {
  if (!img.classList.contains('html-editor__image')) {
    img.classList.add('html-editor__image')
  }
  stripPrefixedClasses(img, ALIGN_CLASS_PREFIX)
  img.classList.add(`${ALIGN_CLASS_PREFIX}${align}`)
  img.dataset.align = align
}

export function applyImageEffect(img: HTMLImageElement, effect: ImageEffect) {
  if (!img.classList.contains('html-editor__image')) {
    img.classList.add('html-editor__image')
  }
  stripPrefixedClasses(img, EFFECT_CLASS_PREFIX)
  if (effect !== 'none') {
    img.classList.add(`${EFFECT_CLASS_PREFIX}${effect}`)
  }
  img.dataset.fx = effect
}

function ensureAbsolutePlacement(img: HTMLImageElement) {
  const parent = img.offsetParent instanceof HTMLElement ? img.offsetParent : img.parentElement
  const editor = img.closest('.html-editor__content') as HTMLElement | null
  const host = editor ?? parent
  if (!host) return

  const hostRect = host.getBoundingClientRect()
  const imgRect = img.getBoundingClientRect()
  const top = imgRect.top - hostRect.top + host.scrollTop
  const left = imgRect.left - hostRect.left + host.scrollLeft

  if (!img.style.width) {
    img.style.width = `${Math.round(imgRect.width)}px`
  }
  img.style.height = 'auto'
  img.style.top = `${Math.round(top)}px`
  img.style.left = `${Math.round(left)}px`
}

function clearAbsolutePlacement(img: HTMLImageElement) {
  img.style.top = ''
  img.style.left = ''
  // width را برای resize نگه می‌داریم
}

/** هنگام درج عکس، چینش پیش‌فرض مربعی راست */
export function defaultImageClassName(): string {
  return 'html-editor__image html-editor__image--wrap-square html-editor__image--align-right'
}
