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
    const base = { dark: false, disguise: false, reduced: false, paused: false }
    expect(variablesFor(ballPack.manifest, base)).toEqual(ballPack.manifest.variables?.light)
    expect(variablesFor(ballPack.manifest, { ...base, dark: true })).toEqual(ballPack.manifest.variables?.dark)
  })
})
