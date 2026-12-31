import { describe, expect, it } from 'vitest'
import type { BusEventName, BusEvents } from './contract'
import {
  DEFAULT_CONFIG,
  createDirector,
  reduce,
  type DirectorConfig,
  type DirectorEffect,
  type DirectorInit,
  type DirectorInput,
  type DirectorState,
  type Profile,
} from './Director'
import type { SeasonNow } from './seasons'

const T0 = 1_000_000

function ev<K extends BusEventName>(name: K, ...payload: BusEvents[K] extends Record<string, never> ? [] : [BusEvents[K]]): DirectorInput {
  return { type: 'event', name, payload: payload[0] ?? {} }
}

const page: DirectorInput = ev('page:enter', { kind: 'dashboard' })
const poke: DirectorInput = { type: 'poke' }

const NEW_YEAR_DAY: SeasonNow = { id: 'new-year', today: true }
const NEW_YEAR_WINDOW: SeasonNow = { id: 'new-year', today: false }
const VALENTINE: SeasonNow = { id: 'valentines-day', today: false }

/** Runs [seconds since start, input] under a profile and a season; the person has not been greeted today. */
function run(
  profile: Profile,
  season: SeasonNow | null,
  steps: Array<[number, DirectorInput]>,
  init: Partial<DirectorInit> = {},
  over: Partial<DirectorConfig> = {},
): DirectorEffect[] {
  const cfg: DirectorConfig = { ...DEFAULT_CONFIG, profile, season, ...over }
  let state: DirectorState = createDirector({ now: T0, authenticated: true, lastWelcomeAt: null, hintSeen: true, ...init })
  const effects: DirectorEffect[] = []
  for (const [seconds, input] of steps) {
    const result = reduce(state, input, T0 + seconds * 1000, cfg)
    state = result.state
    effects.push(...result.effects)
  }
  return effects
}

const spoken = (effects: DirectorEffect[]): string[] => effects.flatMap((e) => (e.type === 'speak' ? [e.phrase] : []))
const moves = (effects: DirectorEffect[]): string[] => effects.flatMap((e) => (e.type === 'move' ? [e.move] : []))

describe('Director, the day of a holiday (R-28, a)', () => {
  it('congratulates in place of the greeting, with a nod, on the day itself', () => {
    const effects = run('lively', NEW_YEAR_DAY, [[0, page]])
    expect(spoken(effects)).toEqual(['season.new-year.greeting'])
    expect(moves(effects)).toEqual(['nod'])
  })

  it('still keeps the time of the greeting: the person is greeted once in eight hours, the congratulation counts', () => {
    const effects = run('lively', NEW_YEAR_DAY, [[0, page]])
    expect(effects).toContainEqual({ type: 'persist', lastWelcomeAt: T0 })
    expect(spoken(run('lively', NEW_YEAR_DAY, [[0, page]], { lastWelcomeAt: T0 - 60_000 }))).toEqual([])
  })

  it('says it once in the session, not on every page', () => {
    const effects = run('lively', NEW_YEAR_DAY, [[0, page], [10, page], [20, page]])
    expect(spoken(effects)).toEqual(['season.new-year.greeting'])
  })

  it('greets as always on the other days of the window', () => {
    expect(spoken(run('lively', NEW_YEAR_WINDOW, [[0, page]]))).toEqual(['welcome'])
  })

  it('greets as always where the profile is not lively', () => {
    expect(spoken(run('calm', NEW_YEAR_DAY, [[0, page]]))).toEqual(['welcome'])
    expect(spoken(run('plain', NEW_YEAR_DAY, [[0, page]]))).toEqual(['welcome'])
  })

  it('greets as always when there is no season to speak of, or the reaction is off', () => {
    expect(spoken(run('lively', null, [[0, page]]))).toEqual(['welcome'])
    expect(spoken(run('lively', NEW_YEAR_DAY, [[0, page]], {}, { disabled: ['seasons'] }))).toEqual(['welcome'])
  })

  it('says nothing at all in the quiet mode, as the greeting does not', () => {
    const effects = run('lively', NEW_YEAR_DAY, [[0, page]], { quiet: true })
    expect(spoken(effects)).toEqual([])
    expect(moves(effects)).toEqual([])
  })

  it('does not nod while the animation is paused or reduced', () => {
    for (const modifiers of [{ paused: true }, { reduced: true }]) {
      const effects = run('lively', NEW_YEAR_DAY, [[0, page]], { modifiers })
      expect(spoken(effects)).toEqual(['season.new-year.greeting'])
      expect(moves(effects)).toEqual([])
    }
  })

  it('does not congratulate on a tab nobody sees, nor on the heels of an unsafe state', () => {
    expect(spoken(run('lively', NEW_YEAR_DAY, [[0, page]], { hidden: true }))).toEqual(['welcome'])
    const afterSecret = run('lively', NEW_YEAR_DAY, [[0, ev('field:focus', { sensitive: true, kind: 'password' })], [1, page]])
    expect(spoken(afterSecret)).toEqual(['welcome'])
  })
})

describe('Director, the answers to the clicks in a season (R-28, b)', () => {
  it('answers a series with the festive remark and a nod, in the steps and the silence of R-26', () => {
    const effects = run('lively', VALENTINE, [[0, poke], [5, poke], [8, poke], [10, poke], [200, poke], [309, poke]], { lastWelcomeAt: T0 })
    expect(spoken(effects)).toEqual(Array(4).fill('season.valentines-day.poke'))
    expect(moves(effects)).toEqual(['nod', 'nod', 'nod', 'nod'])
  })

  it('answers with the grumbles outside a season, and with a huff', () => {
    const effects = run('lively', null, [[0, poke], [5, poke]], { lastWelcomeAt: T0 })
    expect(spoken(effects)).toEqual(['grumble.poke.1', 'grumble.poke.2'])
    expect(moves(effects)).toEqual(['huff', 'huff'])
  })

  it('answers with the grumbles when the reaction is off', () => {
    const effects = run('lively', VALENTINE, [[0, poke]], { lastWelcomeAt: T0 }, { disabled: ['seasons'] })
    expect(spoken(effects)).toEqual(['grumble.poke.1'])
  })

  it('keeps quiet in the quiet mode and where the profile is not lively', () => {
    expect(spoken(run('lively', VALENTINE, [[0, poke]], { quiet: true, lastWelcomeAt: T0 }))).toEqual([])
    expect(spoken(run('calm', VALENTINE, [[0, poke]], { lastWelcomeAt: T0 }))).toEqual([])
  })

  it('does not answer in the seconds after an unsafe state', () => {
    const effects = run('lively', VALENTINE, [[0, ev('toast', { level: 'error' })], [2, { type: 'tick' }], [4, poke]], { lastWelcomeAt: T0 })
    expect(spoken(effects).filter((phrase) => phrase.startsWith('season.'))).toEqual([])
  })
})
