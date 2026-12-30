import { describe, expect, it } from 'vitest'
import type { BusEventName, BusEvents } from './contract'
import {
  DEFAULT_CHARACTER,
  DEFAULT_CONFIG,
  createDirector,
  reduce,
  type DirectorConfig,
  type DirectorEffect,
  type DirectorInit,
  type DirectorInput,
  type DirectorResult,
  type DirectorState,
  type Profile,
} from './Director'

const T0 = 1_000_000

function ev<K extends BusEventName>(name: K, ...payload: BusEvents[K] extends Record<string, never> ? [] : [BusEvents[K]]): DirectorInput {
  return { type: 'event', name, payload: payload[0] ?? {} }
}

const tick: DirectorInput = { type: 'tick' }
const activity: DirectorInput = { type: 'activity' }
const poke: DirectorInput = { type: 'poke' }
const start = (id = 1): DirectorInput => ev('request:start', { id, background: false })
const end = (id = 1, ok = true): DirectorInput => ev('request:end', { id, ms: 1, ok })
const announce: DirectorInput = { type: 'quiet', on: true, announce: true }

interface Played {
  last: DirectorResult
  /** Every effect with the second it came at, counted from the start. */
  log: Array<[number, DirectorEffect]>
}

/** Runs [seconds since start, input] under a profile; the welcome and the hint stay out of the way. */
function run(
  profile: Profile,
  steps: Array<[number, DirectorInput]>,
  init: Partial<DirectorInit> = {},
  over: Partial<DirectorConfig> = {},
): Played {
  const cfg: DirectorConfig = { ...DEFAULT_CONFIG, profile, ...over }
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

const spoken = (p: Played): string[] => p.log.flatMap(([, e]) => (e.type === 'speak' ? [e.phrase] : []))
const moves = (p: Played): string[] => p.log.flatMap(([, e]) => (e.type === 'move' ? [e.move] : []))
const grumbles = (p: Played): string[] => spoken(p).filter((phrase) => phrase.startsWith('grumble.'))

/** A request that runs from the start to the end second, with a tick at each of the given seconds. */
const wait = (until: number, ticks: number[]): Array<[number, DirectorInput]> => [
  [0, start()],
  ...ticks.map((t): [number, DirectorInput] => [t, tick]),
  [until, end()],
]

describe('Director, character: the profiles', () => {
  it('keeps the plain profile as it was: no pose, no remark of the character, no life', () => {
    const p = run('plain', [
      [0, start()],
      [31, tick],
      [61, tick],
      [90, end()],
      [91, poke],
      [92, announce],
      [298.7, tick],
      [1200, activity],
    ])
    expect(moves(p)).toEqual([])
    expect(grumbles(p)).toEqual([])
    expect(p.last.state.modifiers.life).toBe(false)
  })

  it('lets the calm profile yawn before the sleep and stretch on waking, and say nothing', () => {
    const p = run('calm', [
      [0, start()],
      [31, tick],
      [61, tick],
      [90, end()],
      [91, poke],
      [92, announce],
      [298.6, tick],
      [299, tick],
      [1200, activity],
    ])
    expect(moves(p)).toEqual(['yawn', 'stretch'])
    expect(grumbles(p)).toEqual([])
    expect(p.last.state.modifiers.life).toBe(true)
  })

  it('lets the lively profile grumble in a long wait, and be relieved', () => {
    const p = run('lively', wait(85, [8.1, 31, 61]))
    expect(p.log).toEqual([
      [8.1, { type: 'speak', phrase: 'long-wait' }],
      [31, { type: 'speak', phrase: 'grumble.wait' }],
      [31, { type: 'move', move: 'squint' }],
      [61, { type: 'speak', phrase: 'grumble.wait-long' }],
      [61, { type: 'move', move: 'huff' }],
      [85, { type: 'speak', phrase: 'grumble.relief' }],
    ])
  })

  it('does not grumble about a short wait, a failed one or the panel\'s own polls', () => {
    expect(grumbles(run('lively', wait(20, [8.1, 19])))).toEqual([])
    expect(grumbles(run('lively', [[0, ev('request:start', { id: 1, background: true })], [90, tick]]))).toEqual([])
    const failed = run('lively', [[0, start()], [9, tick], [31, tick], [100, end(1, false)]])
    expect(grumbles(failed)).toEqual(['grumble.wait'])
  })

  it('drops the relief that falls inside the cooldown of remarks, with its pose', () => {
    const p = run('lively', wait(70, [8.1, 31, 61]))
    expect(grumbles(p)).toEqual(['grumble.wait', 'grumble.wait-long'])
    expect(moves(p)).toEqual(['squint', 'huff'])
  })

  it('asks to be woken for the yawn and for the steps of a long wait only when the profile lets it', () => {
    const lively = run('lively', [[0, start()], [8.1, tick]]).last
    expect(lively.wakeAt).toBe(T0 + 30_000)
    const calm = run('calm', [[0, start()], [8.1, tick]]).last
    expect(calm.wakeAt).toBe(T0 + 298_500)
    const plain = run('plain', [[0, start()], [8.1, tick]]).last
    expect(plain.wakeAt).toBe(T0 + 300_000)
  })
})

describe('Director, character: the yawn and the life', () => {
  it('yawns once, 1.5 s before the sleep, and not again until the next activity', () => {
    const p = run('calm', [[298.4, tick], [298.6, tick], [299.5, tick], [301, tick]])
    expect(p.log).toEqual([[298.6, { type: 'move', move: 'yawn' }]])
    const again = run('calm', [[298.6, tick], [299, activity], [597.6, tick]])
    expect(moves(again)).toEqual(['yawn', 'yawn'])
  })

  it('gives the pack leave to live in idle only while the moment allows it', () => {
    const life = (steps: Array<[number, DirectorInput]>, init: Partial<DirectorInit> = {}): boolean => run('calm', steps, init).last.state.modifiers.life
    expect(life([[1, tick]])).toBe(true)
    expect(life([[1, { type: 'modifier', name: 'paused', on: true }]])).toBe(false)
    expect(life([[1, { type: 'modifier', name: 'reduced', on: true }]])).toBe(false)
    expect(life([[1, { type: 'hidden', on: true }]])).toBe(false)
    expect(life([[1, ev('field:focus', { sensitive: true, kind: 'password' })]])).toBe(false)
  })

  it('makes no pose when it is paused, reduced or out of sight', () => {
    for (const quiet of [
      { type: 'modifier', name: 'paused', on: true },
      { type: 'modifier', name: 'reduced', on: true },
      { type: 'hidden', on: true },
    ] as DirectorInput[]) {
      expect(moves(run('lively', [[0, quiet], [298.6, tick], [1200, activity]]))).toEqual([])
    }
  })

  it('does not take the life away from a character with the quiet mode on: the quiet mode holds remarks back, not moves', () => {
    const p = run('lively', [[298.6, tick]], { quiet: true })
    expect(moves(p)).toEqual(['yawn'])
  })
})

describe('Director, character: where it stays silent', () => {
  it('makes no pose and no remark in a state that is not safe, nor for ten seconds after it', () => {
    const states: Array<[string, Array<[number, DirectorInput]>]> = [
      ['privacy', [[290, ev('field:focus', { sensitive: true, kind: 'password' })], [298, ev('field:blur')]]],
      ['danger', [[290, ev('confirm:open', { destructive: true, origin: 'dialog' })], [298, ev('confirm:close', { accepted: false })]]],
      ['offline', [[290, { type: 'online', online: false }], [298, { type: 'online', online: true }]]],
      ['error', [[296.5, ev('toast', { level: 'error' })]]],
      ['blocked', [[297.5, ev('page:enter', { kind: 'forbidden' })]]],
      ['lost', [[297.5, ev('page:enter', { kind: 'notFound' })]]],
    ]
    for (const [name, steps] of states) {
      const p = run('lively', [...steps, [298.6, tick], [299.5, tick]])
      expect(moves(p), name).toEqual([])
    }
  })

  it('does not grumble in a wait while the secret field is open, and does it when the field closes and ten seconds pass', () => {
    const p = run('lively', [
      [0, start()],
      [5, ev('field:focus', { sensitive: true, kind: 'password' })],
      [31, tick],
      [40, ev('field:blur')],
      [45, tick],
      [51, tick],
    ])
    expect(p.log.filter(([, e]) => e.type === 'speak' && e.phrase === 'grumble.wait')).toEqual([[51, { type: 'speak', phrase: 'grumble.wait' }]])
  })

  it('stays silent while the browser is offline and for ten seconds after it is back', () => {
    const p = run('lively', [
      [0, start()],
      [20, { type: 'online', online: false }],
      [31, tick],
      [35, { type: 'online', online: true }],
      [44, tick],
      [46, tick],
    ])
    expect(p.log.filter(([, e]) => e.type === 'speak' && e.phrase === 'grumble.wait').map(([at]) => at)).toEqual([46])
  })

  it('does not answer clicks right after an error, and answers them later', () => {
    const p = run('lively', [[0, ev('toast', { level: 'error' })], [5, poke], [20, poke]])
    expect(grumbles(p)).toEqual(['grumble.poke.1'])
    expect(p.log.find(([, e]) => e.type === 'speak' && e.phrase === 'grumble.poke.1')?.[0]).toBe(20)
  })

  it('says nothing in a tab nobody sees, and keeps the grumble for when the person comes back', () => {
    const p = run('lively', [
      [0, start()],
      [1, { type: 'hidden', on: true }],
      [9, tick],
      [31, tick],
      [40, { type: 'hidden', on: false }],
      [41, tick],
    ])
    expect(p.log.filter(([, e]) => e.type === 'speak' && e.phrase === 'grumble.wait').map(([at]) => at)).toEqual([40])
  })

  it('holds the remarks back in the quiet mode, and the last word is the only one', () => {
    const quiet = run('lively', wait(90, [8.1, 31, 61]), { quiet: true })
    expect(spoken(quiet)).toEqual([])
    const word = run('lively', [[0, announce], [1, poke]])
    expect(spoken(word)).toEqual(['grumble.quiet'])
  })
})

describe('Director, character: waking (R-25)', () => {
  it('stretches on waking from any sleep and remarks only on a sleep of ten minutes or more', () => {
    const short = run('lively', [[899, activity]])
    expect(moves(short)).toEqual(['stretch'])
    expect(grumbles(short)).toEqual([])
    const long = run('lively', [[900, activity]])
    expect(moves(long)).toEqual(['stretch'])
    expect(grumbles(long)).toEqual(['grumble.wake'])
  })

  it('does not stretch for an ordinary activity', () => {
    expect(moves(run('lively', [[10, activity], [20, activity]]))).toEqual([])
  })

  it('remarks on waking at most once in half an hour', () => {
    const p = run('lively', [[900, activity], [1800, activity], [2700, activity], [3600, activity]])
    expect(p.log.filter(([, e]) => e.type === 'speak').map(([at]) => at)).toEqual([900, 2700])
  })

  it('makes no remark on waking in the calm profile', () => {
    expect(grumbles(run('calm', [[900, activity]]))).toEqual([])
  })
})

describe('Director, character: the clicks (R-26)', () => {
  it('climbs three steps and then keeps quiet for five minutes', () => {
    const p = run('lively', [[0, poke], [5, poke], [8, poke], [10, poke], [200, poke], [309, poke]])
    expect(p.log.filter(([, e]) => e.type === 'speak')).toEqual([
      [0, { type: 'speak', phrase: 'grumble.poke.1' }],
      [5, { type: 'speak', phrase: 'grumble.poke.2' }],
      [8, { type: 'speak', phrase: 'grumble.poke.3' }],
      [309, { type: 'speak', phrase: 'grumble.poke.1' }],
    ])
    expect(moves(p)).toEqual(['huff', 'huff', 'huff', 'huff'])
  })

  it('goes back to the first step when the next series comes after more than twenty seconds', () => {
    const p = run('lively', [[0, poke], [21, poke], [30, poke]])
    expect(grumbles(p)).toEqual(['grumble.poke.1', 'grumble.poke.1', 'grumble.poke.2'])
  })

  it('does not wait for the cooldown of remarks, since the person started it', () => {
    // The error speaks and starts the cooldown of remarks; the silence after it runs from the tick the runtime makes when the error moment ends.
    const p = run('lively', [[0, ev('toast', { level: 'error' })], [2, tick], [13, poke], [14, poke]])
    expect(grumbles(p)).toEqual(['grumble.poke.1', 'grumble.poke.2'])
  })

  it('answers nothing in the calm and plain profiles', () => {
    expect(spoken(run('calm', [[0, poke]]))).toEqual([])
    expect(spoken(run('plain', [[0, poke]]))).toEqual([])
  })

  it('does not answer in the quiet mode', () => {
    expect(spoken(run('lively', [[0, poke]], { quiet: true }))).toEqual([])
  })
})

describe('Director, character: the quiet mode (R-27)', () => {
  it('says the last word once the person has switched the quiet mode on, with a nod', () => {
    const p = run('lively', [[0, announce]])
    expect(p.log).toEqual([
      [0, { type: 'speak', phrase: 'grumble.quiet' }],
      [0, { type: 'move', move: 'nod' }],
    ])
  })

  it('does not say it for the quiet mode of the page load or of the administrator', () => {
    expect(spoken(run('lively', [[0, { type: 'quiet', on: true }]]))).toEqual([])
    expect(spoken(run('lively', [[0, announce]], { quiet: true }))).toEqual([])
  })

  it('says it at most once a minute', () => {
    const off: DirectorInput = { type: 'quiet', on: false }
    const p = run('lively', [[0, announce], [10, off], [20, announce], [30, off], [61, announce]])
    expect(spoken(p)).toEqual(['grumble.quiet', 'grumble.quiet'])
    expect(p.log.filter(([, e]) => e.type === 'speak').map(([at]) => at)).toEqual([0, 61])
  })

  it('says nothing in the calm profile', () => {
    expect(spoken(run('calm', [[0, announce]]))).toEqual([])
  })
})

describe('Director, character: the limits', () => {
  it('lets the next wait grumble not earlier than three minutes after one that did', () => {
    const p = run('lively', [
      [0, start(1)],
      [9, tick],
      [31, tick],
      [40, end(1)],
      [100, start(2)],
      [109, tick],
      [131, tick],
      [150, end(2)],
      [300, start(3)],
      [309, tick],
      [331, tick],
    ])
    const grumbled = p.log.filter(([, e]) => e.type === 'speak' && e.phrase === 'grumble.wait').map(([at]) => at)
    expect(grumbled).toEqual([31, 331])
  })

  it('does not start the three minutes for a wait that did not grumble', () => {
    const p = run('lively', [[0, start(1)], [20, end(1)], [21, start(2)], [30, tick], [52, tick]])
    expect(grumbles(p)).toEqual(['grumble.wait'])
  })

  it('stops at the most remarks in a page load', () => {
    const character = { ...DEFAULT_CHARACTER, maxLines: 2 }
    const p = run('lively', [[0, poke], [1, poke], [2, poke], [900, activity]], {}, { character })
    expect(grumbles(p)).toEqual(['grumble.poke.1', 'grumble.poke.2'])
  })

  it('counts the remarks of the character and not the ones the panel makes anyway', () => {
    const p = run('lively', [[0, ev('toast', { level: 'error' })], [2, tick], [20, poke]])
    expect(spoken(p)).toEqual(['error', 'grumble.poke.1'])
    expect(p.last.state.lines).toBe(1)
  })
})

describe('Director, character: the switches', () => {
  it('stops the life, the yawn and the stretch with the life off, and leaves the grumbling with its poses', () => {
    const p = run('lively', wait(85, [8.1, 31, 61]).concat([[298.6, tick], [900, activity]]), {}, { disabled: ['life'] })
    expect(moves(p)).toEqual(['squint', 'huff'])
    expect(grumbles(p)).toEqual(['grumble.wait', 'grumble.wait-long', 'grumble.relief', 'grumble.wake'])
    expect(p.last.state.modifiers.life).toBe(false)
  })

  it('stops the grumbling in a wait, the relief, the wake-up remark and the last word with the grumbling off', () => {
    const p = run('lively', [...wait(85, [31, 61]), [900, activity], [901, announce]], {}, { disabled: ['grumble'] })
    expect(grumbles(p)).toEqual([])
    expect(moves(p)).toEqual(['stretch'])
  })

  it('stops the answer to the clicks with the clicks off, and leaves the rest', () => {
    const p = run('lively', [[0, poke], [1, start()], [10, tick], [32, tick]], {}, { disabled: ['poke'] })
    expect(grumbles(p)).toEqual(['grumble.wait'])
  })
})

describe('Director, character: it is a function of its input', () => {
  it('gives the same result for the same afternoon', () => {
    const steps: Array<[number, DirectorInput]> = [
      [0, start()],
      [31, tick],
      [61, tick],
      [85, end()],
      [90, poke],
      [95, poke],
      [1000, activity],
      [1001, announce],
    ]
    expect(JSON.stringify(run('lively', steps))).toBe(JSON.stringify(run('lively', steps)))
  })
})
