/**
 * The seasonal looks and the days of the holidays (R-19, R-28, docs/internal/behaviors.md). The calendar is the
 * runtime's, not the pack's and not the server's: the date is the person's own, by the time zone of the browser, and
 * the 256th day of the year (Programmer's Day) cannot be written as a date. The ids are the ones a pack may name in
 * `seasons` (src/Pack/ManifestValidator.php keeps the same list, in the same order).
 */
export const SEASONS = ['new-year', 'valentines-day', 'defenders-day', 'womens-day', 'programmers-day', 'halloween'] as const

export type SeasonId = (typeof SEASONS)[number]

/** A holiday on one day lasts this many days either side of it. */
const MARGIN_DAYS = 3
const DAY_MS = 86_400_000

export interface SeasonNow {
  id: SeasonId
  /** The day of the holiday itself, not only a day of its season. */
  today: boolean
}

/** A calendar date as a day number, so that the changes of the clock in a time zone cannot move it. */
function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month, day) / DAY_MS)
}

/**
 * The season the date falls in, or null when it falls in none. The windows do not overlap. Only the date is read:
 * it is the browser's local one.
 */
export function seasonOn(date: Date): SeasonNow | null {
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()

  if ((month === 11 && day >= 20) || (month === 0 && day <= 10)) {
    return { id: 'new-year', today: (month === 11 && day === 31) || (month === 0 && day === 1) }
  }
  if (month === 9 && day >= 24) return { id: 'halloween', today: day === 31 }

  const today = dayNumber(year, month, day)
  const holidays: ReadonlyArray<readonly [SeasonId, number]> = [
    ['valentines-day', dayNumber(year, 1, 14)],
    ['defenders-day', dayNumber(year, 1, 23)],
    ['womens-day', dayNumber(year, 2, 8)],
    ['programmers-day', dayNumber(year, 0, 1) + 255],
  ]
  for (const [id, holiday] of holidays) {
    if (Math.abs(today - holiday) <= MARGIN_DAYS) return { id, today: today === holiday }
  }
  return null
}
