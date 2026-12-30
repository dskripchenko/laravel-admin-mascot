import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { MascotState } from './Director'
import { ballPack, resolveState, variablesFor, type PackManifest } from './pack'

const ALL_STATES: MascotState[] = [
  'idle',
  'sleep',
  'welcome',
  'thinking',
  'long-wait',
  'search',
  'shrug',
  'success',
  'error',
  'danger',
  'privacy',
  'blocked',
  'lost',
  'offline',
]

const manifest = (states: MascotState[]): PackManifest => ({
  ...ballPack.manifest,
  states: Object.fromEntries(states.map((state) => [state, {}])),
})

describe('the built-in ball pack', () => {
  it('draws every state the Director can choose', () => {
    for (const state of ALL_STATES) expect(ballPack.manifest.states[state]).toBeDefined()
  })

  it('has a license and light and dark colours with the same names', () => {
    expect(ballPack.manifest.license).toBe('MIT')
    const light = Object.keys(ballPack.manifest.variables?.light ?? {}).sort()
    const dark = Object.keys(ballPack.manifest.variables?.dark ?? {}).sort()
    expect(light.length).toBeGreaterThan(0)
    expect(dark).toEqual(light)
  })

  it('is a well-formed SVG with a place for the gaze', () => {
    const doc = new DOMParser().parseFromString(ballPack.svg, 'image/svg+xml')
    expect(doc.querySelector('parsererror')).toBeNull()
    expect(doc.documentElement.localName).toBe('svg')
    expect(doc.querySelector('[data-gaze], .eyes')).not.toBeNull()
  })

  it('carries no script and no external reference', () => {
    expect(ballPack.svg).not.toMatch(/<script|onload=|onclick=|javascript:|href="http/i)
  })
})

describe('resolveState', () => {
  it('returns the state itself when the pack draws it', () => {
    expect(resolveState('lost', manifest(ALL_STATES))).toBe('lost')
  })

  it('walks the chain for a state the pack does not draw', () => {
    expect(resolveState('long-wait', manifest(['idle', 'thinking']))).toBe('thinking')
    expect(resolveState('lost', manifest(['idle', 'search']))).toBe('search')
    expect(resolveState('blocked', manifest(['idle']))).toBe('idle')
  })

  it('returns null when nothing in the chain is drawn', () => {
    expect(resolveState('error', manifest([]))).toBeNull()
  })
})

describe('variablesFor', () => {
  it('chooses by the dark modifier', () => {
    const base = { dark: false, disguise: false, reduced: false, paused: false, life: false }
    expect(variablesFor(ballPack.manifest, base)).toEqual(ballPack.manifest.variables?.light)
    expect(variablesFor(ballPack.manifest, { ...base, dark: true })).toEqual(ballPack.manifest.variables?.dark)
  })
})

describe('the poses and the life of the ball', () => {
  // Vitest hands a stylesheet imported by the pack over as an empty text, so the check reads the file (the tests run from the package root).
  const css = readFileSync('resources/packs/ball/ball.css', 'utf8')
  const moves = ['yawn', 'stretch', 'squint', 'huff', 'nod'] as const

  it('declares the five poses, none longer than two seconds', () => {
    expect(Object.keys(ballPack.manifest.moves ?? {}).sort()).toEqual([...moves].sort())
    for (const move of moves) {
      const duration = ballPack.manifest.moves?.[move]?.duration ?? 0
      expect(duration, move).toBeGreaterThan(0)
      expect(duration, move).toBeLessThanOrEqual(2000)
    }
  })

  it('draws every pose it declares', () => {
    for (const move of moves) expect(css, move).toContain(`svg[data-move="${move}"]`)
  })

  it('keeps the moves in groups of their own, so that they do not fight for one transform', () => {
    const doc = new DOMParser().parseFromString(ballPack.svg, 'image/svg+xml')
    expect(doc.querySelector('.mover > .sway > .wiggle > .stretch > .squash')).not.toBeNull()
    expect(doc.querySelector('.squash > .glance > .eyes')).not.toBeNull()
    expect(doc.querySelector('.squash > .grump')).not.toBeNull()
  })

  it('lets the life run only in idle, with the life on, and never while paused, reduced or in a pose', () => {
    const rules = css.split('\n').filter((line) => line.includes('[data-modifiers~="life"]'))
    expect(rules).toHaveLength(4)
    for (const rule of rules) {
      expect(rule).toContain('svg[data-state="idle"]')
      expect(rule).toContain(':not([data-modifiers~="paused"])')
      expect(rule).toContain(':not([data-modifiers~="reduced"])')
      expect(rule).toContain(':not([data-move])')
    }
  })

  it('takes the idle moves out of step by the delays the runtime sets', () => {
    expect(css).toContain('var(--life-a, 0)')
    expect(css).toContain('var(--life-b, 0)')
  })
})
