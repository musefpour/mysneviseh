/** تاریخ/زمان جلالی با Intl (بدون وابستگی خارجی) */

const JALALI_LOCALE = 'fa-IR-u-ca-persian'

export function formatJalaliDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat(JALALI_LOCALE, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function formatJalaliTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatJalaliDateTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat(JALALI_LOCALE, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

/** نمونه: ۱۴۰۴/۰۵/۲۲ */
export function formatJalaliDateLong(date: Date = new Date()): string {
  return new Intl.DateTimeFormat(JALALI_LOCALE, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}
