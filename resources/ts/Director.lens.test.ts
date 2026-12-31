import { describe, expect, it } from 'vitest'
import type { BusEventName, BusEvents, RequestTiming } from './contract'
import {
  DEFAULT_CONFIG,
  createDirector,
  reduce,
  type DirectorConfig,
  type DirectorEffect,
  type DirectorInit,
  type DirectorInput,
  type DirectorResult,
  type DirectorState,
} from './Director'

const T0 = 1_000_000
const TIMING: RequestTiming = { total: 3900, db: 2700, dbCount: 41, http: 600 }

function ev<K extends BusEventName>(name: K, ...payload: BusEvents[K] extends Record<string, never> ? [] : [BusEvents[K]]): DirectorInput {
  return { type: 'event', name, payload: payload[0] ?? {} }
}

const begin = (id = 1, background = false): DirectorInput => ev('request:start', { id, background })
const finish = (id = 1, over: Partial<BusEvents['request:end']> = {}): DirectorInput =>
  ev('request:end', { id, ms: 4200, ok: true, timing: TIMING, ...over })
const asking = (on: boolean): DirectorInput => ({ type: 'asking', on })

interface Played {
  last: DirectorResult
  log: Array<[number, DirectorEffect]>
}

function run(steps: Array<[number, DirectorInput]>, over: Partial<DirectorConfig> = {}, init: Partial<DirectorInit> = {}): Played {
  const cfg: DirectorConfig = { ...DEFAULT_CONFIG, lens: true, ...over }
  let state: DirectorState = createDirector({ now: T0, authenticated: true, lastWelcomeAt: T0, hintSeen: true, ...init })
  let last: DirectorResult = { state, effects: [], wakeAt: null }
  const log: Played['log'] = []
  for (const [seconds, input] of steps) {
    last = reduce(state, input, T0 + seconds * 1000, cfg)
    state = last.state
    for (const effect of last.effects) log.push([seconds, effect])
  }
  return { last, log }
}

const lenses = (played: Played): Array<[number, DirectorEffect]> => played.log.filter(([, effect]) => effect.type === 'lens')
const slow: Array<[number, DirectorInput]> = [[0, begin()], [4.2, finish()]]

describe('Director: the lens (R-22)', () => {
  it('speaks once a request that kept the person waiting ends, with what the server measured', () => {
    expect(lenses(run(slow))).toEqual([[4.2, { type: 'lens', ms: 4200, timing: TIMING }]])
  })

  it('speaks for every profile: it is not a remark of the character', () => {
    for (const profile of ['plain', 'calm', 'lively'] as const) expect(lenses(run(slow, { profile }))).toHaveLength(1)
  })

  it('takes the wait of the person for the time, not the total of the server', () => {
    expect(lenses(run([[0, begin()], [2.9, finish(1, { ms: 2900 })]]))).toEqual([])
    expect(lenses(run([[0, begin()], [3, finish(1, { ms: 3000, timing: { total: 100 } })]]))).toHaveLength(1)
  })

  it.each([
    ['the setting is off', slow, { lens: false }, {}],
    ['the person switched the reaction off', slow, { disabled: ['lens'] as const }, {}],
    ['the request is a background one', [[0, begin(1, true)], [4.2, finish()]] as Array<[number, DirectorInput]>, {}, {}],
    ['the request had no start the Director saw', [[4.2, finish()]] as Array<[number, DirectorInput]>, {}, {}],
    ['the request failed', [[0, begin()], [4.2, finish(1, { ok: false, error: 'server' })]] as Array<[number, DirectorInput]>, {}, {}],
    ['the request ended with no timing', [[0, begin()], [4.2, finish(1, { timing: undefined })]] as Array<[number, DirectorInput]>, {}, {}],
    ['the timing has no total', [[0, begin()], [4.2, finish(1, { timing: { db: 1 } as unknown as RequestTiming })]] as Array<[number, DirectorInput]>, {}, {}],
    ['the server says it worked longer than the person waited', [[0, begin()], [4.2, finish(1, { timing: { total: 4300 } })]] as Array<[number, DirectorInput]>, {}, {}],
    ['it is the quiet mode', slow, {}, { quiet: true }],
    ['the person is not signed in', slow, {}, { authenticated: false }],
    ['the tab is hidden', [[0, { type: 'hidden', on: true } as DirectorInput], ...slow] as Array<[number, DirectorInput]>, {}, {}],
    ['the animation is paused', [[0, { type: 'modifier', name: 'paused', on: true } as DirectorInput], ...slow] as Array<[number, DirectorInput]>, {}, {}],
    ['a secret is on the screen', [[0, ev('field:focus', { sensitive: true, kind: 'password' })], ...slow] as Array<[number, DirectorInput]>, {}, {}],
    ['the system is offline', [[0, { type: 'online', online: false } as DirectorInput], ...slow] as Array<[number, DirectorInput]>, {}, {}],
  ])('says nothing when %s', (_name, steps, over, init) => {
    expect(lenses(run(steps, over as Partial<DirectorConfig>, init as Partial<DirectorInit>))).toEqual([])
  })

  it('keeps still for ten seconds after an unsafe state', () => {
    const steps: Array<[number, DirectorInput]> = [
      [0, ev('field:focus', { sensitive: true, kind: 'password' })],
      [3, ev('field:blur')],
      [3, begin()],
      [5, finish(1, { ms: 3500 })],
    ]
    expect(lenses(run(steps))).toEqual([])
    expect(lenses(run([...steps.slice(0, 3), [14, finish(1, { ms: 11_000 })]]))).toHaveLength(1)
  })

  it('speaks again only a minute after, and the person who waited again in between hears nothing', () => {
    const again = (from: number): Array<[number, DirectorInput]> => [[from, begin(2)], [from + 4.2, finish(2)]]
    expect(lenses(run([...slow, ...again(30)]))).toHaveLength(1)
    expect(lenses(run([...slow, ...again(70)]))).toHaveLength(2)
  })

  it('waits for the common cooldown of the lines of the mascot', () => {
    const steps: Array<[number, DirectorInput]> = [
      [0, begin()],
      [3, ev('notifications:change', { unread: 1, added: 1, level: 'warning' })],
      [4.2, finish()],
    ]
    const played = run(steps, { signalPhrases: true })
    expect(played.log.map(([, effect]) => effect.type)).toEqual(['speak'])
  })

  it('follows the "still working" line of the same wait, which has just started that cooldown', () => {
    const steps: Array<[number, DirectorInput]> = [[0, begin()], [8.1, { type: 'tick' }], [12, finish(1, { ms: 12_000, timing: { total: 11_000 } })]]
    const played = run(steps)
    expect(played.log.map(([, effect]) => (effect.type === 'speak' ? effect.phrase : effect.type))).toEqual(['long-wait', 'lens'])
  })

  it('does not follow a "still working" line that was never said (the quiet mode held it back)', () => {
    const steps: Array<[number, DirectorInput]> = [[0, begin()], [8.1, { type: 'tick' }], [12, finish(1, { ms: 12_000, timing: { total: 11_000 } })]]
    expect(lenses(run(steps, {}, { quiet: true }))).toEqual([])
  })

  it('says nothing for the mascot own question, while it is in flight and when it is over', () => {
    const steps: Array<[number, DirectorInput]> = [[0, asking(true)], [1, begin()], [5.2, finish()], [6, asking(false)]]
    expect(lenses(run(steps))).toEqual([])
    expect(lenses(run([...steps, [10, begin(2)], [14.2, finish(2)]]))).toHaveLength(1)
  })

  it('thinks with the person while the question is waited for, and stops when it is over', () => {
    const waiting = run([[0, asking(true)], [1.3, { type: 'tick' }]])
    expect(waiting.last.state.state).toBe('thinking')
    expect(waiting.last.wakeAt).not.toBeNull()
    const done = run([[0, asking(true)], [1.3, { type: 'tick' }], [2, asking(false)]])
    expect(done.last.state.state).toBe('idle')
    expect(done.last.state.requests).toEqual({})
  })

  it('does not count the question as a request of the panel when it ends', () => {
    const played = run([[0, asking(true)], [2, begin()], [3, finish(1, { ms: 1000, timing: undefined })], [4, asking(false)]])
    expect(played.last.state.requests).toEqual({})
    expect(played.last.state.asking).toBe(false)
  })
})
