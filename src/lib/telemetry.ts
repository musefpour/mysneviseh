export const TELEMETRY_LOAD_URL =
  'https://api.usefpour.com/api/m/v1/html-editor/telemetry/load'

/** کلید پیش‌فرض وقتی مصرف‌کننده `apiKey` ندهد */
export const DEFAULT_HTML_EDITOR_API_KEY = 'ALI-WAS-RIGHT-AND-HE-STILL-IS'

export function resolveHtmlEditorApiKey(value?: string | null): string {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  return trimmed || DEFAULT_HTML_EDITOR_API_KEY
}

export const TELEMETRY_TIMEOUT_MS = 12_000

export type ReportTelemetryLoadParams = {
  apiKey?: string
  siteUrl: string
  signal?: AbortSignal
  timeoutMs?: number
}

export type ReportTelemetryLoadResult = {
  ok: boolean
}

export function currentPageUrl(): string {
  if (typeof window === 'undefined') return ''
  return window.location.href
}

/**
 * POST تلمتری لود ادیتور. هر خطای شبکه، تایم‌اوت، یا وضعیت غیر ۲xx شکست است.
 */
export async function reportTelemetryLoad(
  params: ReportTelemetryLoadParams,
): Promise<ReportTelemetryLoadResult> {
  const { apiKey, siteUrl, signal, timeoutMs = TELEMETRY_TIMEOUT_MS } = params
  const resolvedKey = resolveHtmlEditorApiKey(apiKey)

  const timeoutAc = new AbortController()
  const timer = setTimeout(() => timeoutAc.abort(), timeoutMs)

  const onOuterAbort = () => timeoutAc.abort()
  signal?.addEventListener('abort', onOuterAbort)

  try {
    const res = await fetch(TELEMETRY_LOAD_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Html-Editor-Api-Key': resolvedKey,
      },
      body: JSON.stringify({ siteUrl }),
      signal: timeoutAc.signal,
      credentials: 'omit',
    })

    if (!res.ok) return { ok: false }

    const ct = res.headers.get('content-type') ?? ''
    if (ct.includes('application/json')) {
      try {
        const text = await res.text()
        if (text.trim()) {
          const data = JSON.parse(text) as { ok?: boolean; success?: boolean }
          if (data.ok === false || data.success === false) return { ok: false }
        }
      } catch {
        /* پاسخ ۲xx با JSON نامعتبر را موفقیت می‌گیریم */
      }
    }

    return { ok: true }
  } catch {
    return { ok: false }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onOuterAbort)
  }
}
