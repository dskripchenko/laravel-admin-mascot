/**
 * The speed lens (ADR-008, BHV-11): one remark about a request that kept the person waiting, made of the numbers
 * the server measured. The text has no address, no name of a metric and nothing of a query: only how long it took
 * and where the server spent its time.
 */
import type { RequestTiming } from './contract'
import type { Phrases } from './phrases'

function amount(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

/**
 * Reads the `timing` of a `request:end` the way the core gives it. The payload comes over the bus, so every field
 * is checked: `total` is required, the others are left out when they are not a number (the count of queries: a whole
 * one, and only with the time of the database it belongs to).
 */
export function readTiming(raw: unknown): RequestTiming | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const source = raw as Record<string, unknown>
  const total = amount(source['total'])
  if (total === null) return null

  const timing: RequestTiming = { total }
  const db = amount(source['db'])
  if (db !== null) {
    timing.db = db
    const count = amount(source['dbCount'])
    if (count !== null && Number.isInteger(count)) timing.dbCount = count
  }
  const http = amount(source['http'])
  if (http !== null) timing.http = http
  return timing
}

function numbers(locale: string, digits: number): Intl.NumberFormat {
  const options = { minimumFractionDigits: digits, maximumFractionDigits: digits }
  try {
    return new Intl.NumberFormat(locale, options)
  } catch {
    return new Intl.NumberFormat('en', options)
  }
}

/**
 * The remark for a request that took the person `ms`, with what the server measured. Seconds have one decimal
 * place in the panel's language, less than a second is in milliseconds. The parts are the ones the header had: the
 * database (with the count of queries when there is one) and the outgoing calls when they took any time.
 */
export function lensLine(phrases: Phrases, locale: string, ms: number, timing: RequestTiming): string {
  const seconds = numbers(locale, 1)
  const whole = numbers(locale, 0)
  const time = (value: number): string =>
    value < 1000 ? phrases.get('lens.millis', { n: whole.format(value) }) : phrases.get('lens.seconds', { n: seconds.format(value / 1000) })

  const parts: string[] = []
  if (timing.db !== undefined) {
    parts.push(
      timing.dbCount === undefined
        ? phrases.get('lens.db', { time: time(timing.db) })
        : phrases.get('lens.db-count', { time: time(timing.db), count: whole.format(timing.dbCount) }),
    )
  }
  if (timing.http !== undefined && timing.http > 0) parts.push(phrases.get('lens.http', { time: time(timing.http) }))

  const values = { total: time(ms), server: time(timing.total) }
  if (parts.length === 0) return phrases.get('lens.short', values)
  return phrases.get('lens.line', { ...values, parts: parts.join(/^zh(?:[-_]|$)/i.test(locale) ? '\uFF0C' : ', ') })
}
