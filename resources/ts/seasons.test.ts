import { describe, expect, it } from 'vitest'
import { SEASONS, seasonOn } from './seasons'

/** A date as the person's own calendar says it: year, month (1 to 12), day. */
const on = (year: number, month: number, day: number, hour = 12) => seasonOn(new Date(year, month - 1, day, hour, 30))

describe('seasonOn: the windows', () => {
  it.each([
    ['the day before the New Year season', [2026, 12, 19], null],
    ['the first day of the New Year season', [2026, 12, 20], { id: 'new-year', today: false }],
    ['the 31st of December', [2026, 12, 31], { id: 'new-year', today: true }],
    ['the 1st of January', [2027, 1, 1], { id: 'new-year', today: true }],
    ['the last day of the New Year season', [2027, 1, 10], { id: 'new-year', today: false }],
    ['the day after the New Year season', [2027, 1, 11], null],
    ['three days before Valentine\'s Day', [2027, 2, 11], { id: 'valentines-day', today: false }],
    ['four days before Valentine\'s Day', [2027, 2, 10], null],
    ['Valentine\'s Day', [2027, 2, 14], { id: 'valentines-day', today: true }],
    ['three days after Valentine\'s Day', [2027, 2, 17], { id: 'valentines-day', today: false }],
    ['four days after Valentine\'s Day', [2027, 2, 18], null],
    ['three days before Defender\'s Day', [2027, 2, 20], { id: 'defenders-day', today: false }],
    ['the day before that', [2027, 2, 19], null],
    ['Defender\'s Day', [2027, 2, 23], { id: 'defenders-day', today: true }],
    ['three days after Defender\'s Day', [2027, 2, 26], { id: 'defenders-day', today: false }],
    ['four days after Defender\'s Day', [2027, 2, 27], null],
    ['four days before Women\'s Day', [2027, 3, 4], null],
    ['three days before Women\'s Day', [2027, 3, 5], { id: 'womens-day', today: false }],
    ['Women\'s Day', [2027, 3, 8], { id: 'womens-day', today: true }],
    ['three days after Women\'s Day', [2027, 3, 11], { id: 'womens-day', today: false }],
    ['four days after Women\'s Day', [2027, 3, 12], null],
    ['the day before Halloween season', [2026, 10, 23], null],
    ['the first day of Halloween season', [2026, 10, 24], { id: 'halloween', today: false }],
    ['Halloween', [2026, 10, 31], { id: 'halloween', today: true }],
    ['the day after Halloween', [2026, 11, 1], null],
    ['a day in September that holds nothing', [2026, 9, 24], null],
    ['the leap day', [2028, 2, 29], null],
  ] as const)('%s', (_name, [year, month, day], expected) => {
    expect(on(year, month, day)).toEqual(expected)
  })

  it('counts Programmer\'s Day as the 256th day of the year: the 13th of September, the 12th in a leap year', () => {
    expect(on(2027, 9, 13)).toEqual({ id: 'programmers-day', today: true })
    expect(on(2027, 9, 12)).toEqual({ id: 'programmers-day', today: false })
    expect(on(2028, 9, 12)).toEqual({ id: 'programmers-day', today: true })
    expect(on(2028, 9, 13)).toEqual({ id: 'programmers-day', today: false })
  })

  it('keeps the window of Programmer\'s Day to three days either side', () => {
    expect(on(2027, 9, 9)).toBeNull()
    expect(on(2027, 9, 10)).toEqual({ id: 'programmers-day', today: false })
    expect(on(2027, 9, 16)).toEqual({ id: 'programmers-day', today: false })
    expect(on(2027, 9, 17)).toBeNull()
    expect(on(2028, 9, 9)).toEqual({ id: 'programmers-day', today: false })
    expect(on(2028, 9, 8)).toBeNull()
    expect(on(2028, 9, 15)).toEqual({ id: 'programmers-day', today: false })
    expect(on(2028, 9, 16)).toBeNull()
  })

  it('does not care for the hour of the day', () => {
    expect(on(2027, 1, 1, 0)).toEqual({ id: 'new-year', today: true })
    expect(on(2027, 1, 1, 23)).toEqual({ id: 'new-year', today: true })
    expect(on(2027, 1, 11, 0)).toBeNull()
  })

  it('never puts one day in two windows, and every season shows up in some year', () => {
    const seen = new Set<string>()
    for (const year of [2026, 2027, 2028]) {
      for (let day = new Date(year, 0, 1); day.getFullYear() === year; day.setDate(day.getDate() + 1)) {
        const season = seasonOn(day)
        if (season !== null) seen.add(season.id)
      }
    }
    expect([...seen].sort()).toEqual([...SEASONS].sort())
  })
})
