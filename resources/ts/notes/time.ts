const pad = (n: number): string => String(n).padStart(2, '0')

export type Snooze = '10m' | '1h' | 'tomorrow'

/** A moment as the field `datetime-local` wants it: the person's own time, to the minute. */
export function toInput(ms: number): string {
  const at = new Date(ms)
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}`
}

/** The moment a field holds, as the ISO 8601 time in UTC the server takes; null for an empty or an unfinished field. */
export function fromInput(value: string): string | null {
  const ms = value === '' ? NaN : new Date(value).getTime()
  return Number.isNaN(ms) ? null : new Date(ms).toISOString()
}

export function showTime(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(ms)
  } catch {
    return new Date(ms).toLocaleString()
  }
}

/** When a reminder put off comes back: in ten minutes, in an hour, or tomorrow at nine by the person's own clock (the server does not know the time zone). */
export function snoozeAt(kind: Snooze, now: number): string {
  const at = new Date(now)
  if (kind === '10m') at.setTime(now + 10 * 60_000)
  else if (kind === '1h') at.setTime(now + 60 * 60_000)
  else {
    at.setDate(at.getDate() + 1)
    at.setHours(9, 0, 0, 0)
  }
  return at.toISOString()
}
