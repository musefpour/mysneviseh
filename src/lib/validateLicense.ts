export type ValidateLicenseParams = {
  licenseKey: string
  siteUrl: string
  validateUrl: string
  signal?: AbortSignal
}

export type ValidateLicenseResult = {
  ok: boolean
  message?: string
}

/**
 * POST به `validateUrl` با بدنهٔ JSON `{ licenseKey, siteUrl }`.
 * موفق: پاسخ ۲xx و در صورت JSON، فیلدهای `valid` / `ok` نباید صریحاً false باشند.
 */
export async function validateLicense(
  params: ValidateLicenseParams,
): Promise<ValidateLicenseResult> {
  const { licenseKey, siteUrl, validateUrl, signal } = params

  let res: Response
  try {
    res = await fetch(validateUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ licenseKey, siteUrl }),
      signal,
      credentials: 'omit',
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'خطای شبکه'
    return { ok: false, message: `ارتباط با سرور لایسنس برقرار نشد: ${msg}` }
  }

  const ct = res.headers.get('content-type') ?? ''
  if (ct.includes('application/json')) {
    try {
      const data = (await res.json()) as {
        valid?: boolean
        ok?: boolean
        message?: string
        error?: string
      }
      if (data.valid === false || data.ok === false) {
        return {
          ok: false,
          message: data.message ?? data.error ?? 'لایسنس رد شد.',
        }
      }
    } catch {
      if (!res.ok) {
        return { ok: false, message: `پاسخ نامعتبر از سرور (${res.status})` }
      }
    }
  }

  if (!res.ok) {
    return {
      ok: false,
      message: `لایسنس معتبر نیست (${res.status}).`,
    }
  }

  return { ok: true }
}
