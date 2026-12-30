import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFS, loadPrefs, loadWelcomeAt, savePrefs, saveWelcomeAt } from './storage'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('the personal choices kept in the browser', () => {
  it('starts with no choice of its own', () => {
    expect(loadPrefs()).toEqual({ quiet: null, paused: null, hidden: null, corner: null, seen: [] })
    expect(loadPrefs()).not.toBe(DEFAULT_PREFS)
  })

  it('keeps what was saved, including an explicit "no"', () => {
    savePrefs({ quiet: false, paused: true, hidden: false, corner: 'top-left', seen: ['search'] })
    expect(loadPrefs()).toEqual({ quiet: false, paused: true, hidden: false, corner: 'top-left', seen: ['search'] })
  })

  it('reads only booleans, strings and the four corners out of what it finds', () => {
    localStorage.setItem(
      'admin-mascot:prefs:v1',
      JSON.stringify({ quiet: 'yes', paused: 1, hidden: null, corner: 'middle', seen: ['search', 4, {}] }),
    )
    expect(loadPrefs()).toEqual({ quiet: null, paused: null, hidden: null, corner: null, seen: ['search'] })
  })

  it('reads a store written before the corner was kept as no choice of a corner', () => {
    localStorage.setItem('admin-mascot:prefs:v1', JSON.stringify({ quiet: true, paused: null, hidden: null, seen: [] }))
    expect(loadPrefs()).toEqual({ quiet: true, paused: null, hidden: null, corner: null, seen: [] })
  })

  it('starts over from a value that is not an object, or not JSON', () => {
    for (const stored of ['null', '"x"', '12', '{not json', '[]']) {
      localStorage.setItem('admin-mascot:prefs:v1', stored)
      expect(loadPrefs(), stored).toEqual({ quiet: null, paused: null, hidden: null, corner: null, seen: [] })
    }
  })

  it('survives a storage that refuses to read or to write', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(loadPrefs()).toEqual({ quiet: null, paused: null, hidden: null, corner: null, seen: [] })
    expect(() => savePrefs(DEFAULT_PREFS)).not.toThrow()
    expect(loadWelcomeAt()).toBeNull()
    expect(() => saveWelcomeAt(5)).not.toThrow()
  })

  it('survives a window with no storage at all', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(loadPrefs()).toEqual({ quiet: null, paused: null, hidden: null, corner: null, seen: [] })
    expect(() => savePrefs(DEFAULT_PREFS)).not.toThrow()
    expect(loadWelcomeAt()).toBeNull()
  })
})

describe('the time of the last welcome', () => {
  it('round-trips', () => {
    expect(loadWelcomeAt()).toBeNull()
    saveWelcomeAt(1_700_000_000_000)
    expect(loadWelcomeAt()).toBe(1_700_000_000_000)
  })

  it('ignores a value that is not a positive time', () => {
    for (const stored of ['abc', '-5', '0', 'Infinity']) {
      localStorage.setItem('admin-mascot:welcome-at:v1', stored)
      expect(loadWelcomeAt(), stored).toBeNull()
    }
  })
})
