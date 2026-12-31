import { afterEach, describe, expect, it } from 'vitest'
import { fromInput, showTime, snoozeAt, toInput } from './notes/time'

const ZONES = ['Europe/Moscow', 'America/Los_Angeles', 'UTC'] as const
const original = process.env['TZ']

afterEach(() => {
  if (original === undefined) delete process.env['TZ']
  else process.env['TZ'] = original
})

describe('the time of a reminder', () => {
  it('is typed in the person\'s own time and goes to the server as UTC', () => {
    process.env['TZ'] = 'Europe/Moscow'
    expect(fromInput('2027-01-01T18:30')).toBe('2027-01-01T15:30:00.000Z')
    process.env['TZ'] = 'America/Los_Angeles'
    expect(fromInput('2027-01-01T18:30')).toBe('2027-01-02T02:30:00.000Z')
  })

  it('comes back from the server in the person\'s own time', () => {
    process.env['TZ'] = 'Europe/Moscow'
    expect(toInput(Date.parse('2027-01-01T15:30:00Z'))).toBe('2027-01-01T18:30')
    process.env['TZ'] = 'America/Los_Angeles'
    expect(toInput(Date.parse('2027-01-01T15:30:00Z'))).toBe('2027-01-01T07:30')
  })

  it('makes nothing of an empty or an unfinished field', () => {
    expect(fromInput('')).toBeNull()
    expect(fromInput('2027-01-01T')).toBeNull()
    expect(fromInput('soon')).toBeNull()
  })

  it('is shown in the language of the page, and still shown for a language the browser does not know', () => {
    const at = Date.parse('2027-01-01T15:30:00Z')
    expect(showTime(at, 'en')).toMatch(/2027|27/)
    expect(showTime(at, 'not a language tag!')).toMatch(/\d/)
  })
})

describe('putting a reminder off (SCN-152)', () => {
  const ten = Date.parse('2027-01-01T10:00:00+03:00')

  it.each(ZONES)('adds ten minutes and an hour to the moment, in %s', (zone) => {
    process.env['TZ'] = zone
    expect(snoozeAt('10m', ten)).toBe('2027-01-01T07:10:00.000Z')
    expect(snoozeAt('1h', ten)).toBe('2027-01-01T08:00:00.000Z')
  })

  it('takes tomorrow at nine by the clock of the person: UTC+3', () => {
    process.env['TZ'] = 'Europe/Moscow'
    expect(snoozeAt('tomorrow', ten)).toBe('2027-01-02T06:00:00.000Z')
  })

  it('takes tomorrow at nine by the clock of the person: UTC-8', () => {
    process.env['TZ'] = 'America/Los_Angeles'
    // 10:00 in Moscow is 23:00 of the day before in Los Angeles: tomorrow there is the 1st, 09:00 local, 17:00 UTC.
    expect(snoozeAt('tomorrow', ten)).toBe('2027-01-01T17:00:00.000Z')
  })

  it('does not take tomorrow from the UTC date', () => {
    process.env['TZ'] = 'Europe/Moscow'
    // 23:30 in Moscow is 20:30 UTC of the same day; tomorrow at nine in Moscow is 06:00 UTC of the next day.
    expect(snoozeAt('tomorrow', Date.parse('2027-01-01T23:30:00+03:00'))).toBe('2027-01-02T06:00:00.000Z')
  })
})
