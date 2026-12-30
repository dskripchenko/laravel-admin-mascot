import { describe, expect, it } from 'vitest'
import type { BusEventName, BusEvents } from './contract'
import {
  DEFAULT_CONFIG,
  concernLevel,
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
    const { last, effects } = play([[0, page], [10, page]], { hintSeen: true })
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

/** Like play(), with the config's own fields changed. */
function playWith(
  config: Partial<typeof DEFAULT_CONFIG>,
  steps: Array<[number, DirectorInput]>,
  init: Partial<DirectorInit> = {},
): { last: DirectorResult; effects: DirectorEffect[] } {
  let state: DirectorState = createDirector({ now: T0, authenticated: true, lastWelcomeAt: null, ...init })
  let last: DirectorResult = { state, effects: [], wakeAt: null }
  const effects: DirectorEffect[] = []
  for (const [seconds, input] of steps) {
    last = reduce(state, input, T0 + seconds * 1000, { ...DEFAULT_CONFIG, ...config })
    state = last.state
    effects.push(...last.effects)
  }
  return { last, effects }
}

describe('Director: reactions that are switched off', () => {
  const start = ev('request:start', { id: 1, background: false })
  const failed = ev('request:end', { id: 1, ms: 5, ok: false, error: 'server' })

  it('does not welcome, speak or remember a welcome', () => {
    const { last, effects } = playWith({ disabled: ['welcome'] }, [[0, ev('page:enter', { kind: 'dashboard' })]])
    expect(last.state.state).toBe('idle')
    expect(effects).toEqual([])
    expect(last.state.lastWelcomeAt).toBeNull()
  })

  it('still welcomes when only another reaction is off', () => {
    const { effects } = playWith({ disabled: ['thinking'] }, [[0, ev('page:enter', { kind: 'dashboard' })]])
    expect(effects.map((e) => e.type)).toEqual(['persist', 'speak'])
  })

  it('does not think, but still loses patience', () => {
    const steps = (s: number): Array<[number, DirectorInput]> => [[0, start], [s, tick()]]
    expect(playWith({ disabled: ['thinking'] }, steps(2)).last.state.state).toBe('idle')
    expect(playWith({ disabled: ['thinking'] }, steps(9)).last.state.state).toBe('long-wait')
  })

  it('does not lose patience aloud, and falls back to thinking', () => {
    const { last, effects } = playWith({ disabled: ['long-wait'] }, [[0, start], [9, tick()]])
    expect(last.state.state).toBe('thinking')
    expect(effects).toEqual([])
  })

  it('does not follow a search, nor shrug at it', () => {
    const open = ev('search:open')
    const empty = ev('search:results', { count: 0, empty: true })
    expect(playWith({ disabled: ['search'] }, [[0, open]]).last.state.state).toBe('idle')
    expect(playWith({ disabled: ['shrug'] }, [[0, open], [1, empty]]).last.state.state).toBe('search')
    expect(playWith({ disabled: ['search'] }, [[0, open], [1, empty]]).last.state.state).toBe('shrug')
  })

  it('does not cheer and keeps the cooldown for later', () => {
    const toast = ev('toast', { level: 'success' })
    const { last } = playWith({ disabled: ['success'] }, [[0, toast]])
    expect(last.state.state).toBe('idle')
    expect(last.state.cooldownUntil.success).toBe(0)
  })

  it('does not show or say an error, for a server failure or an error toast', () => {
    const a = playWith({ disabled: ['error'] }, [[0, start], [1, failed]])
    expect(a.last.state.state).toBe('idle')
    expect(a.effects).toEqual([])
    const b = playWith({ disabled: ['error'] }, [[0, ev('toast', { level: 'error' })]])
    expect(b.last.state.state).toBe('idle')
    expect(b.effects).toEqual([])
  })

  it('stays calm at a destructive confirmation', () => {
    const { last, effects } = playWith({ disabled: ['danger'] }, [[0, ev('confirm:open', { destructive: true, origin: 'dialog' })]])
    expect(last.state.state).toBe('idle')
    expect(effects).toEqual([])
  })

  it('keeps its eyes open at a password field', () => {
    const { last } = playWith({ disabled: ['privacy'] }, [[0, ev('field:focus', { sensitive: true, kind: 'password' })]])
    expect(last.state.state).toBe('idle')
  })

  it('has no moment for a forbidden or missing page', () => {
    expect(playWith({ disabled: ['blocked'] }, [[0, ev('page:enter', { kind: 'forbidden' })]]).last.state.state).not.toBe('blocked')
    expect(playWith({ disabled: ['lost'] }, [[0, ev('page:enter', { kind: 'notFound' })]]).last.state.state).not.toBe('lost')
  })

  it('does not go offline for the person who switched it off', () => {
    expect(playWith({ disabled: ['offline'] }, [[0, { type: 'online', online: false }]]).last.state.state).toBe('idle')
    expect(playWith({}, [[0, { type: 'online', online: false }]]).last.state.state).toBe('offline')
  })
})

describe('Director: the search hint', () => {
  const page = ev('page:enter', { kind: 'dashboard' })
  const hints = (effects: DirectorEffect[]): DirectorEffect[] =>
    effects.filter((e) => (e.type === 'speak' && e.phrase === 'hint.search') || e.type === 'seen')

  it('speaks six seconds after the first page and marks itself seen', () => {
    const { effects } = play([[0, page], [5.9, tick()], [6.1, tick()]])
    expect(hints(effects)).toEqual([{ type: 'speak', phrase: 'hint.search' }, { type: 'seen', hint: 'search' }])
  })

  it('says nothing before it is due', () => {
    expect(hints(play([[0, page], [5.9, tick()]]).effects)).toEqual([])
  })

  it('asks to be woken when it is due', () => {
    // A welcome moment would wake it sooner; a person welcomed a minute ago has none.
    expect(play([[0, page]], { lastWelcomeAt: T0 }).last.wakeAt).toBe(T0 + 6000)
  })

  it('speaks once per person: not again on later pages or later ticks', () => {
    const { effects } = play([[0, page], [7, tick()], [10, page], [30, tick()]])
    expect(hints(effects)).toHaveLength(2)
  })

  it('does not speak to a person who has already been told', () => {
    expect(hints(play([[0, page], [7, tick()]], { hintSeen: true }).effects)).toEqual([])
  })

  it('waits for a signed-in page: the login form plans nothing', () => {
    const login = ev('page:enter', { kind: 'login' })
    expect(hints(play([[0, login], [10, tick()]], { authenticated: false }).effects)).toEqual([])
  })

  it('is dropped in quiet mode, without being marked seen, and not retried on this load', () => {
    const { effects, last } = play([[0, page], [7, tick()], [20, tick()]], { quiet: true })
    expect(hints(effects)).toEqual([])
    expect(last.state.hintSeen).toBe(false)
  })

  it('is dropped when the search reaction is off', () => {
    expect(hints(playWith({ disabled: ['search'] }, [[0, page], [7, tick()]]).effects)).toEqual([])
  })

  it('is dropped when the mascot is busy at that moment', () => {
    const start = ev('request:start', { id: 1, background: false })
    const { effects } = play([[0, page], [4, start], [6.1, tick()]])
    expect(hints(effects)).toEqual([])
  })

  it('speaks in spite of the cooldown the welcome left, and sets a new one', () => {
    const { effects, last } = play([[0, page], [6.1, tick()]])
    expect(effects.filter((e) => e.type === 'speak').map((e) => (e as { phrase: string }).phrase)).toEqual(['welcome', 'hint.search'])
    expect(last.state.cooldownUntil.speak).toBe(T0 + 6100 + DEFAULT_CONFIG.cooldownMs.speak)
  })
})

describe('Director: a new notification (R-20)', () => {
  const notice = (level: BusEvents['notifications:change']['level'], added = 1): DirectorInput =>
    ev('notifications:change', { unread: added, added, level })
  const said = (effects: DirectorEffect[]): string[] =>
    effects.filter((e): e is Extract<DirectorEffect, { type: 'speak' }> => e.type === 'speak').map((e) => e.phrase)

  it('cheers at a success notification, for a moment', () => {
    expect(stateAt([[0, notice('success')], [1, tick()]])).toBe('success')
    expect(stateAt([[0, notice('success')], [1.3, tick()]])).toBe('idle')
  })

  it('shows the error for an error notification, and says nothing about it', () => {
    const { last, effects } = play([[0, notice('error')]])
    expect(last.state.state).toBe('error')
    expect(said(effects)).toEqual([])
    expect(said(playWith({ signalPhrases: true }, [[0, notice('error')]]).effects)).toEqual([])
  })

  it('does nothing for an info notification, one without a level or one that was read', () => {
    expect(play([[0, notice('info')]]).last.state.state).toBe('idle')
    expect(play([[0, notice(null)]]).last.state.state).toBe('idle')
    expect(play([[0, notice('success', 0)]]).last.state.state).toBe('idle')
    expect(play([[0, ev('notifications:change', { unread: 0, added: 0, level: null })]]).last.state.state).toBe('idle')
  })

  it('has no line for an info notification or one without a level, even when the lines are on', () => {
    const on = { signalPhrases: true }
    expect(said(playWith(on, [[0, notice('info')]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, notice(null)]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, notice('warning', 0)]]).effects)).toEqual([])
  })

  it('has no line for a warning unless the administrator turned the lines on', () => {
    expect(play([[0, notice('warning')]]).last.state.state).toBe('idle')
    expect(said(play([[0, notice('warning')]]).effects)).toEqual([])
    expect(said(playWith({ signalPhrases: true }, [[0, notice('warning')]]).effects)).toEqual(['notification'])
  })

  it('keeps the line for a warning to the common cooldown of the lines', () => {
    const on = { signalPhrases: true }
    expect(said(playWith(on, [[0, notice('warning')], [5, notice('warning')]]).effects)).toEqual(['notification'])
    expect(said(playWith(on, [[0, notice('warning')], [21, notice('warning')]]).effects)).toEqual(['notification', 'notification'])
  })

  it('keeps the line out of the quiet mode', () => {
    expect(said(playWith({ signalPhrases: true }, [[0, notice('warning')]], { quiet: true }).effects)).toEqual([])
  })

  it('does not cheer twice within thirty seconds, together with the toasts', () => {
    expect(stateAt([[0, notice('success')], [2, tick()], [10, notice('success')]])).toBe('idle')
    expect(stateAt([[0, ev('toast', { level: 'success' })], [2, tick()], [10, notice('success')]])).toBe('idle')
    expect(stateAt([[0, notice('success')], [31, notice('success')]])).toBe('success')
  })

  it('waits for the tab to be seen: nothing happens in a hidden one', () => {
    const hidden: DirectorInput = { type: 'hidden', on: true }
    const { last, effects } = playWith({ signalPhrases: true }, [[0, hidden], [1, notice('success')], [2, notice('error')], [3, notice('warning')]])
    expect(last.state.state).toBe('idle')
    expect(said(effects)).toEqual([])
    expect(play([[0, hidden], [1, { type: 'hidden', on: false }], [2, notice('success')]]).last.state.state).toBe('success')
  })

  it('has its own switch, and the switches of success and error hold as well', () => {
    expect(playWith({ disabled: ['notifications'] }, [[0, notice('success')]]).last.state.state).toBe('idle')
    expect(playWith({ disabled: ['notifications'] }, [[0, notice('error')]]).last.state.state).toBe('idle')
    expect(said(playWith({ disabled: ['notifications'], signalPhrases: true }, [[0, notice('warning')]]).effects)).toEqual([])
    expect(playWith({ disabled: ['success'] }, [[0, notice('success')]]).last.state.state).toBe('idle')
    expect(playWith({ disabled: ['error'] }, [[0, notice('error')]]).last.state.state).toBe('idle')
    // The toasts do not depend on the switch of the notifications.
    expect(playWith({ disabled: ['notifications'] }, [[0, ev('toast', { level: 'success' })]]).last.state.state).toBe('success')
  })

  it('keeps the line for a safe moment: not over a secret, and not in the seconds after it', () => {
    const on = { signalPhrases: true }
    const focus = ev('field:focus', { sensitive: true, kind: 'password' })
    const blur = ev('field:blur')
    expect(said(playWith(on, [[0, focus], [1, notice('warning')]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, focus], [1, blur], [5, notice('warning')]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, focus], [1, blur], [20, notice('warning')]]).effects)).toEqual(['notification'])
  })
})

describe('Director: the mood of the system (R-21)', () => {
  const status = (key: string, value: BusEvents['status:change']['status']): DirectorInput => ev('status:change', { key, status: value })
  const said = (effects: DirectorEffect[]): string[] =>
    effects.filter((e): e is Extract<DirectorEffect, { type: 'speak' }> => e.type === 'speak').map((e) => e.phrase)
  const on = { signalPhrases: true }

  it('wears the modifier while an indicator is in warning or error, and takes it off at ok', () => {
    expect(play([[0, status('admin.health', 'warning')]]).last.state.modifiers.concern).toBe(true)
    expect(play([[0, status('admin.health', 'error')]]).last.state.modifiers.concern).toBe(true)
    expect(play([[0, status('admin.health', 'warning')], [1, status('admin.health', 'ok')]]).last.state.modifiers.concern).toBe(false)
  })

  it('does not count ok or unknown, and keeps the state it was in', () => {
    expect(play([[0, status('admin.health', 'ok')]]).last.state.modifiers.concern).toBe(false)
    expect(play([[0, status('admin.health', 'unknown')]]).last.state.modifiers.concern).toBe(false)
    expect(play([[0, status('admin.health', 'warning')], [1, status('admin.health', 'unknown')]]).last.state.modifiers.concern).toBe(false)
    expect(play([[0, status('admin.health', 'error')]]).last.state.state).toBe('idle')
  })

  it('holds while one of several indicators is not fine', () => {
    const steps: Array<[number, DirectorInput]> = [
      [0, status('admin.health', 'warning')],
      [1, status('admin.jobs', 'error')],
      [2, status('admin.health', 'ok')],
    ]
    expect(play(steps).last.state.modifiers.concern).toBe(true)
    expect(play([...steps, [3, status('admin.jobs', 'ok')]]).last.state.modifiers.concern).toBe(false)
  })

  it('tells the worst status among the indicators', () => {
    expect(concernLevel(play([[0, tick()]]).last.state)).toBeNull()
    expect(concernLevel(play([[0, status('a', 'warning')]]).last.state)).toBe('warning')
    expect(concernLevel(play([[0, status('a', 'warning')], [1, status('b', 'error')]]).last.state)).toBe('error')
  })

  it('has its own switch, and takes effect when the switch is moved', () => {
    expect(playWith({ disabled: ['concern'] }, [[0, status('admin.health', 'error')]]).last.state.modifiers.concern).toBe(false)
    const off = playWith({ disabled: ['concern'] }, [[0, status('admin.health', 'error')]]).last.state
    expect(reduce(off, tick(), T0 + 1000, DEFAULT_CONFIG).state.modifiers.concern).toBe(true)
  })

  it('does not take the state of the character over', () => {
    const { last } = play([[0, status('admin.health', 'error')], [1, ev('request:start', { id: 1, background: false })], [3, tick()]])
    expect(last.state.state).toBe('thinking')
    expect(last.state.modifiers.concern).toBe(true)
  })

  it('forgets the indicators of a person who signed out', () => {
    const out = ev('auth:change', { authenticated: false, impersonating: false, rolePreview: false })
    expect(play([[0, status('admin.health', 'error')], [1, out]]).last.state.modifiers.concern).toBe(false)
  })

  it('has no line unless the administrator turned the lines on', () => {
    expect(said(play([[0, status('admin.health', 'error')]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, status('admin.health', 'error')]]).effects)).toEqual(['concern'])
  })

  it('says a line at the step into error, not at warning, and not again for an indicator that stays in error', () => {
    expect(said(playWith(on, [[0, status('admin.health', 'warning')]]).effects)).toEqual([])
    expect(said(playWith(on, [[0, status('admin.health', 'warning')], [1, status('admin.health', 'error')]]).effects)).toEqual(['concern'])
    expect(said(playWith(on, [[0, status('admin.health', 'error')], [2000, status('admin.health', 'error')]]).effects)).toEqual(['concern'])
  })

  it('says it at most once in thirty minutes', () => {
    const steps: Array<[number, DirectorInput]> = [
      [0, status('admin.health', 'error')],
      [60, status('admin.health', 'ok')],
      [120, status('admin.health', 'error')],
      [1801, status('admin.health', 'ok')],
      [1900, status('admin.health', 'error')],
    ]
    expect(said(playWith(on, steps).effects)).toEqual(['concern', 'concern'])
  })

  it('does not spend the half hour on a line it did not say', () => {
    const hidden: DirectorInput = { type: 'hidden', on: true }
    const shown: DirectorInput = { type: 'hidden', on: false }
    const steps: Array<[number, DirectorInput]> = [
      [0, hidden],
      [1, status('admin.health', 'error')],
      [2, shown],
      [3, status('admin.health', 'ok')],
      [4, status('admin.health', 'error')],
    ]
    const { last, effects } = playWith(on, steps)
    expect(said(effects)).toEqual(['concern'])
    expect(last.state.modifiers.concern).toBe(true)
  })

  it('keeps the line out of the quiet mode and out of the switch of the reaction', () => {
    expect(said(playWith(on, [[0, status('admin.health', 'error')]], { quiet: true }).effects)).toEqual([])
    expect(said(playWith({ ...on, disabled: ['concern'] }, [[0, status('admin.health', 'error')]]).effects)).toEqual([])
  })
})
