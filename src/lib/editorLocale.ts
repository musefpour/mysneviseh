export const EDITOR_LOCALE_IDS = [
  'fa',
  'en',
  'ar',
  'zh',
  'hi',
  'es',
  'fr',
  'bn',
  'pt',
  'ru',
  'ur',
  'id',
  'de',
  'ja',
  'tr',
  'ko',
  'vi',
  'it',
  'th',
] as const

export type EditorLocale = (typeof EDITOR_LOCALE_IDS)[number]

export type EditorLocaleMeta = {
  id: EditorLocale
  label: string
  dir: 'rtl' | 'ltr'
}

export const EDITOR_LOCALES: readonly EditorLocaleMeta[] = [
  { id: 'fa', label: 'فارسی', dir: 'rtl' },
  { id: 'en', label: 'English', dir: 'ltr' },
  { id: 'ar', label: 'العربية', dir: 'rtl' },
  { id: 'zh', label: '中文', dir: 'ltr' },
  { id: 'hi', label: 'हिन्दी', dir: 'ltr' },
  { id: 'es', label: 'Español', dir: 'ltr' },
  { id: 'fr', label: 'Français', dir: 'ltr' },
  { id: 'bn', label: 'বাংলা', dir: 'ltr' },
  { id: 'pt', label: 'Português', dir: 'ltr' },
  { id: 'ru', label: 'Русский', dir: 'ltr' },
  { id: 'ur', label: 'اردو', dir: 'rtl' },
  { id: 'id', label: 'Indonesia', dir: 'ltr' },
  { id: 'de', label: 'Deutsch', dir: 'ltr' },
  { id: 'ja', label: '日本語', dir: 'ltr' },
  { id: 'tr', label: 'Türkçe', dir: 'ltr' },
  { id: 'ko', label: '한국어', dir: 'ltr' },
  { id: 'vi', label: 'Tiếng Việt', dir: 'ltr' },
  { id: 'it', label: 'Italiano', dir: 'ltr' },
  { id: 'th', label: 'ไทย', dir: 'ltr' },
]

export const DEFAULT_EDITOR_LOCALE: EditorLocale = 'fa'

export const LOCALE_STORAGE_KEY = 'mysnevise-locale'

const RTL_LOCALES = new Set<EditorLocale>(
  EDITOR_LOCALES.filter((l) => l.dir === 'rtl').map((l) => l.id),
)

export const CONNECTION_ERROR_MESSAGE: Record<EditorLocale, string> = {
  fa: 'خطا در اتصال به سامانه',
  en: 'Error connecting to the system',
  ar: 'خطأ في الاتصال بالنظام',
  zh: '连接系统时出错',
  hi: 'सिस्टम से कनेक्ट करने में त्रुटि',
  es: 'Error al conectar con el sistema',
  fr: 'Erreur de connexion au système',
  bn: 'সিস্টেমে সংযোগে ত্রুটি',
  pt: 'Erro ao conectar ao sistema',
  ru: 'Ошибка подключения к системе',
  ur: 'سسٹم سے رابطے میں خرابی',
  id: 'Gagal terhubung ke sistem',
  de: 'Fehler beim Verbinden mit dem System',
  ja: 'システムへの接続エラー',
  tr: 'Sisteme bağlanırken hata',
  ko: '시스템 연결 오류',
  vi: 'Lỗi kết nối hệ thống',
  it: 'Errore di connessione al sistema',
  th: 'ข้อผิดพลาดในการเชื่อมต่อระบบ',
}

export const CONNECTION_LOADING_MESSAGE: Record<EditorLocale, string> = {
  fa: 'در حال اتصال به سامانه…',
  en: 'Connecting to the system…',
  ar: 'جارٍ الاتصال بالنظام…',
  zh: '正在连接系统…',
  hi: 'सिस्टम से कनेक्ट हो रहा है…',
  es: 'Conectando con el sistema…',
  fr: 'Connexion au système…',
  bn: 'সিস্টেমের সাথে সংযোগ করা হচ্ছে…',
  pt: 'Conectando ao sistema…',
  ru: 'Подключение к системе…',
  ur: 'سسٹم سے منسلک ہو رہا ہے…',
  id: 'Menghubungkan ke sistem…',
  de: 'Verbindung zum System…',
  ja: 'システムに接続しています…',
  tr: 'Sisteme bağlanılıyor…',
  ko: '시스템에 연결하는 중…',
  vi: 'Đang kết nối hệ thống…',
  it: 'Connessione al sistema…',
  th: 'กำลังเชื่อมต่อระบบ…',
}

export function isEditorLocale(value: unknown): value is EditorLocale {
  return typeof value === 'string' && (EDITOR_LOCALE_IDS as readonly string[]).includes(value)
}

export function localeDir(locale: EditorLocale): 'rtl' | 'ltr' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr'
}

export function detectBrowserLocale(): EditorLocale {
  if (typeof navigator === 'undefined') return DEFAULT_EDITOR_LOCALE
  const lang = (navigator.language || '').toLowerCase()
  const primary = lang.split('-')[0]
  if (primary === 'zh') return 'zh'
  if (primary === 'pt') return 'pt'
  if (primary === 'id' || primary === 'in') return 'id'
  if (primary === 'fa' || primary === 'per') return 'fa'
  if (isEditorLocale(primary)) return primary
  return DEFAULT_EDITOR_LOCALE
}

export function readStoredLocale(
  fallback: EditorLocale = DEFAULT_EDITOR_LOCALE,
): EditorLocale {
  if (typeof window === 'undefined') return fallback
  const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
  if (isEditorLocale(saved)) return saved
  return detectBrowserLocale() || fallback
}

export function persistLocale(locale: EditorLocale) {
  if (typeof window === 'undefined') return
  localStorage.setItem(LOCALE_STORAGE_KEY, locale)
}
