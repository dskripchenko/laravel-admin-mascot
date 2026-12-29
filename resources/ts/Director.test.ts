import { describe, expect, it } from 'vitest'
import type { BusEventName, BusEvents } from './contract'
import {
  DEFAULT_CONFIG,
  createDirector,
  reduce,
  type DirectorEffect,
  type DirectorInit,
  type DirectorInput,
  type DirectorResult,
  type DirectorState,
} from './Director'

const T0 = 1_000_000

function ev<K extends BusEventName>(name: K, ...payload: BusEvents[K] extends Record<string, never> ? [] : [BusEvents[K]]): DirectorInput {
  return { type: 'event', name, payload: payload[0] ?? {} }
}

/** Runs a sequence of [seconds since start, input] and keeps every result. */
function play(
  steps: Array<[number, DirectorInput]>,
  init: Partial<DirectorInit> = {},
): { last: DirectorResult; results: DirectorResult[]; effects: DirectorEffect[] } {
  let state: DirectorState = createDirector({ now: T0, authenticated: true, lastWelcomeAt: null, ...init })
  let last: DirectorResult = { state, effects: [], wakeAt: null }
  const results: DirectorResult[] = []
  const effects: DirectorEffect[] = []
  for (const [seconds, input] of steps) {
    last = reduce(state, input, T0 + seconds * 1000)
    state = last.state
    results.push(last)
    effects.push(...last.effects)
  }
  return { last, results, effects }
}

const tick = (): DirectorInput => ({ type: 'tick' })
const stateAt = (steps: Array<[number, DirectorInput]>, init?: Partial<DirectorInit>): string =>
  play(steps, init).last.state.state

describe('Director: the base', () => {
  it('starts in idle', () => {
    expect(stateAt([[0, tick()]])).toBe('idle')
  })

  it('falls asleep after five minutes without input and wakes on activity', () => {
    expect(stateAt([[299, tick()]])).toBe('idle')
    expect(stateAt([[301, tick()]])).toBe('sleep')
    expect(stateAt([[301, tick()], [302, { type: 'activity' }]])).toBe('idle')
  })

  it('stays awake while the person keeps acting', () => {
    expect(stateAt([[200, { type: 'activity' }], [400, tick()]])).toBe('idle')
  })
})

describe('Director: waiting', () => {
  const start = ev('request:start', { id: 1, background: false })

  it('thinks after 1.2 s and loses patience after 8 s', () => {
    expect(stateAt([[0, start], [1.1, tick()]])).toBe('idle')
    expect(stateAt([[0, start], [1.3, tick()]])).toBe('thinking')
    expect(stateAt([[0, start], [8.1, tick()]])).toBe('long-wait')
  })

  it('goes back to idle when the request ends', () => {
    const end = ev('request:end', { id: 1, ms: 9000, ok: true })
    expect(stateAt([[0, start], [9, tick()], [9.1, end]])).toBe('idle')
  })

  it('counts the oldest request when several run', () => {
    const second = ev('request:start', { id: 2, background: false })
    const endFirst = ev('request:end', { id: 1, ms: 1, ok: true })
    expect(stateAt([[0, start], [5, second], [9, endFirst]])).toBe('thinking')
  })

  it('ignores the panel\'s own polls', () => {
    expect(stateAt([[0, ev('request:start', { id: 1, background: true })], [20, tick()]])).toBe('idle')
  })

  it('says one thing per wait and not again for the same wait', () => {
    const { effects } = play([[0, start], [9, tick()], [10, tick()], [11, tick()]])
    expect(effects.filter((e) => e.type === 'speak')).toEqual([{ type: 'speak', phrase: 'long-wait' }])
  })

  it('asks to be woken when the next threshold is due', () => {
    const first = play([[0, start]]).last
    expect(first.wakeAt).toBe(T0 + 1200)
    const second = play([[0, start], [1.3, tick()]]).last
    expect(second.wakeAt).toBe(T0 + 8000)
  })
})

describe('Director: outcomes', () => {
  it('shows success for a moment and then returns to idle', () => {
    const toast = ev('toast', { level: 'success' })
    expect(stateAt([[0, toast], [1, tick()]])).toBe('success')
    expect(stateAt([[0, toast], [1.3, tick()]])).toBe('idle')
  })

  it('does not cheer twice within thirty seconds', () => {
    const toast = ev('toast', { level: 'success' })
    expect(stateAt([[0, toast], [2, tick()], [10, toast]])).toBe('idle')
    expect(stateAt([[0, toast], [31, toast]])).toBe('success')
  })

  it('shows error for a failed server request and says something short', () => {
    const { last, effects } = play([
      [0, ev('request:start', { id: 1, background: false })],
      [1, ev('request:end', { id: 1, ms: 1000, ok: false, error: 'server' })],
    ])
    expect(last.state.state).toBe('error')
    expect(effects).toContainEqual({ type: 'speak', phrase: 'error' })
  })

  it('reacts once to a failure that comes with its own error toast', () => {
    const { effects } = play([
      [0, ev('request:start', { id: 1, background: false })],
      [1, ev('request:end', { id: 1, ms: 1000, ok: false, error: 'server' })],
      [1, ev('toast', { level: 'error' })],
    ])
    expect(effects.filter((e) => e.type === 'speak')).toHaveLength(1)
  })

  it.each(['unauthenticated', 'forbidden', 'notFound', 'validation'] as const)(
    'does not react to a %s answer',
    (error) => {
      expect(
        stateAt([
          [0, ev('request:start', { id: 1, background: false })],
          [0.5, ev('request:end', { id: 1, ms: 500, ok: false, error })],
        ]),
      ).toBe('idle')
    },
  )

  it('does not react to a failed poll', () => {
    expect(
      stateAt([
        [0, ev('request:start', { id: 1, background: true })],
        [1, ev('request:end', { id: 1, ms: 1000, ok: false, error: 'server' })],
      ]),
    ).toBe('idle')
  })

  it('stays offline while the network is down and recovers on the first answer', () => {
    const down = ev('request:end', { id: 1, ms: 5, ok: false, error: 'network' })
    expect(stateAt([[0, ev('request:start', { id: 1, background: false })], [1, down], [30, tick()]])).toBe('offline')
    expect(
      stateAt([
        [0, ev('request:start', { id: 1, background: false })],
        [1, down],
        [5, ev('request:start', { id: 2, background: false })],
        [6, ev('request:end', { id: 2, ms: 50, ok: true })],
      ]),
    ).toBe('idle')
  })

  it('follows the browser going offline and online', () => {
    expect(stateAt([[0, { type: 'online', online: false }]])).toBe('offline')
    expect(stateAt([[0, { type: 'online', online: false }], [5, { type: 'online', online: true }]])).toBe('idle')
  })
})

describe('Director: modal states', () => {
  it('guards a secret only while a sensitive field has the focus', () => {
    expect(stateAt([[0, ev('field:focus', { sensitive: true, kind: 'password' })]])).toBe('privacy')
    expect(stateAt([[0, ev('field:focus', { sensitive: false, kind: 'text' })]])).toBe('idle')
    expect(
      stateAt([[0, ev('field:focus', { sensitive: true, kind: 'password' })], [1, ev('field:blur')]]),
    ).toBe('idle')
  })

  it('guards a revealed one-time value until the window closes', () => {
    expect(stateAt([[0, ev('reveal:open')]])).toBe('privacy')
    expect(stateAt([[0, ev('reveal:open')], [1, ev('reveal:close')]])).toBe('idle')
  })

  it('warns on a destructive confirmation of either kind and ignores a plain one', () => {
    expect(stateAt([[0, ev('confirm:open', { destructive: true, origin: 'dialog' })]])).toBe('danger')
    expect(stateAt([[0, ev('confirm:open', { destructive: true, origin: 'action' })]])).toBe('danger')
    expect(stateAt([[0, ev('confirm:open', { destructive: false, origin: 'dialog' })]])).toBe('idle')
    expect(
      stateAt([
        [0, ev('confirm:open', { destructive: true, origin: 'dialog' })],
        [1, ev('confirm:close', { accepted: false })],
      ]),
    ).toBe('idle')
  })

  it('puts a secret above a warning, and comes back to the warning afterwards', () => {
    const danger = ev('confirm:open', { destructive: true, origin: 'dialog' })
    const secret = ev('field:focus', { sensitive: true, kind: 'password' })
    expect(stateAt([[0, danger], [1, secret]])).toBe('privacy')
    expect(stateAt([[0, danger], [1, secret], [2, ev('field:blur')]])).toBe('danger')
  })

  it('follows the search palette and shrugs at an empty result', () => {
    expect(stateAt([[0, ev('search:open')]])).toBe('search')
    expect(stateAt([[0, ev('search:open')], [1, ev('search:close')]])).toBe('idle')
    const empty = ev('search:results', { count: 0, empty: true })
    expect(stateAt([[0, ev('search:open')], [1, empty]])).toBe('shrug')
    expect(stateAt([[0, ev('search:open')], [1, empty], [3, tick()]])).toBe('search')
    expect(stateAt([[0, ev('search:results', { count: 3, empty: false })]])).toBe('idle')
  })
})

describe('Director: priorities', () => {
  it('lets a worse moment stand over a better one', () => {
    const fail = ev('toast', { level: 'error' })
    const ok = ev('toast', { level: 'success' })
    expect(stateAt([[0, fail], [0.5, ok]])).toBe('error')
  })

  it('puts an error above a long wait and a wait above the search', () => {
    const start = ev('request:start', { id: 1, background: false })
    expect(stateAt([[0, ev('search:open')], [2, start], [4, tick()]])).toBe('thinking')
    expect(stateAt([[0, start], [9, ev('toast', { level: 'error' })]])).toBe('error')
  })

  it('puts offline above the wait', () => {
    expect(stateAt([[0, ev('request:start', { id: 1, background: false })], [3, { type: 'online', online: false }]])).toBe('offline')
  })

  it('does not let a success interrupt a guarded secret', () => {
    expect(
      stateAt([[0, ev('field:focus', { sensitive: true, kind: 'password' })], [1, ev('toast', { level: 'success' })]]),
    ).toBe('privacy')
  })
})

describe('Director: pages', () => {
  it('shows blocked on a forbidden page and lost on a missing one', () => {
    expect(stateAt([[0, ev('page:enter', { kind: 'forbidden' })]], { authenticated: false })).toBe('blocked')
    expect(stateAt([[0, ev('page:enter', { kind: 'notFound' })]], { authenticated: false })).toBe('lost')
  })

  it('welcomes a signed-in person on the first page, once, and remembers when', () => {
    const page = ev('page:enter', { kind: 'dashboard' })
    const { last, effects } = play([[0, page], [10, page]])
    expect(effects.filter((e) => e.type === 'persist')).toEqual([{ type: 'persist', lastWelcomeAt: T0 }])
    expect(effects.filter((e) => e.type === 'speak')).toEqual([{ type: 'speak', phrase: 'welcome' }])
    expect(last.state.state).toBe('idle')
  })

  it('shows the welcome as a moment', () => {
    expect(stateAt([[0, ev('page:enter', { kind: 'dashboard' })], [1, tick()]])).toBe('welcome')
    expect(stateAt([[0, ev('page:enter', { kind: 'dashboard' })], [3, tick()]])).toBe('idle')
  })

  it('does not welcome again within eight hours, but does after', () => {
    const page = ev('page:enter', { kind: 'dashboard' })
    const recent = T0 - 7 * 3600 * 1000
    expect(play([[0, page]], { lastWelcomeAt: recent }).effects).toEqual([])
    const old = T0 - 9 * 3600 * 1000
    expect(play([[0, page]], { lastWelcomeAt: old }).effects).toContainEqual({ type: 'persist', lastWelcomeAt: T0 })
  })

  it('does not welcome on the login page or a person who is not signed in', () => {
    expect(play([[0, ev('page:enter', { kind: 'login' })]]).effects).toEqual([])
    expect(play([[0, ev('page:enter', { kind: 'login' })]], { authenticated: false }).effects).toEqual([])
    expect(play([[0, ev('page:enter', { kind: 'dashboard' })]], { authenticated: false }).effects).toEqual([])
  })

  it('welcomes again after a sign-out and a sign-in once eight hours have passed', () => {
    const page = ev('page:enter', { kind: 'dashboard' })
    const out = ev('auth:change', { authenticated: false, impersonating: false, rolePreview: false })
    const inAgain = ev('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    const { effects } = play([[0, page], [10, out], [9 * 3600, inAgain], [9 * 3600 + 1, page]])
    expect(effects.filter((e) => e.type === 'persist')).toHaveLength(2)
  })
})

describe('Director: modifiers and speech', () => {
  it('disguises under another account or a role preview, and not otherwise', () => {
    const as = (impersonating: boolean, rolePreview: boolean): DirectorInput =>
      ev('auth:change', { authenticated: true, impersonating, rolePreview })
    expect(play([[0, as(true, false)]]).last.state.modifiers.disguise).toBe(true)
    expect(play([[0, as(false, true)]]).last.state.modifiers.disguise).toBe(true)
    expect(play([[0, as(true, false)], [1, as(false, false)]]).last.state.modifiers.disguise).toBe(false)
  })

  it('follows the theme', () => {
    expect(play([[0, ev('theme:change', { theme: 'dark' })]]).last.state.modifiers.dark).toBe(true)
    expect(play([[0, ev('theme:change', { theme: 'dark' })], [1, ev('theme:change', { theme: 'light' })]]).last.state.modifiers.dark).toBe(false)
  })

  it('takes the paused and reduced modifiers from outside', () => {
    const { last } = play([[0, { type: 'modifier', name: 'paused', on: true }], [1, { type: 'modifier', name: 'reduced', on: true }]])
    expect(last.state.modifiers).toMatchObject({ paused: true, reduced: true })
  })

  it('says nothing in quiet mode but still changes state', () => {
    const { last, effects } = play([
      [0, { type: 'quiet', on: true }],
      [1, ev('confirm:open', { destructive: true, origin: 'dialog' })],
    ])
    expect(effects).toEqual([])
    expect(last.state.state).toBe('danger')
  })

  it('does not speak twice within the cooldown', () => {
    const danger = ev('confirm:open', { destructive: true, origin: 'dialog' })
    const close = ev('confirm:close', { accepted: false })
    const { effects } = play([[0, danger], [1, close], [5, danger], [6, close], [30, danger]])
    expect(effects.filter((e) => e.type === 'speak')).toHaveLength(2)
  })

  it('does nothing for an event it does not know', () => {
    const { last, effects } = play([[0, ev('locale:change', { locale: 'ru' })]])
    expect(effects).toEqual([])
    expect(last.state.state).toBe('idle')
  })

  it('is idempotent: a repeated event changes no state and gives no effects', () => {
    const secret = ev('field:focus', { sensitive: true, kind: 'password' })
    const { results } = play([[0, secret], [1, secret]])
    expect(results[1]!.state.state).toBe('privacy')
    expect(results[1]!.effects).toEqual([])
  })
})

describe('Director: configuration', () => {
  it('takes the thresholds from the configuration', () => {
    let state = createDirector({ now: T0, authenticated: true, lastWelcomeAt: null })
    const cfg = { ...DEFAULT_CONFIG, thinkingMs: 100 }
    state = reduce(state, ev('request:start', { id: 1, background: false }), T0, cfg).state
    expect(reduce(state, tick(), T0 + 150, cfg).state.state).toBe('thinking')
  })
})
