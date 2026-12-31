import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { MascotState } from './Director'
import { ballPack, fetchPack, parsePack, resolveState, variablesFor, type PackManifest } from './pack'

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

describe('resolveState with the chains of a pack', () => {
  const chains = (fallbacks: PackManifest['fallbacks'], states: MascotState[]): PackManifest => ({ ...manifest(states), fallbacks })

  it('takes the chain of the pack before the default one', () => {
    const own = chains({ 'long-wait': ['search', 'idle'] }, ['idle', 'search', 'thinking'])
    expect(resolveState('long-wait', own)).toBe('search')
    expect(resolveState('long-wait', manifest(['idle', 'search', 'thinking']))).toBe('thinking')
  })

  it('leaves the character as it is when the chain of the pack holds nothing it draws', () => {
    expect(resolveState('error', chains({ error: ['danger'] }, ['idle']))).toBeNull()
  })

  it('still answers for a state the pack does not name a chain for', () => {
    expect(resolveState('lost', chains({ 'long-wait': ['idle'] }, ['idle', 'search']))).toBe('search')
  })

  it('has a chain for the celebration, which the Director does not choose yet', () => {
    expect(resolveState('celebrate' as MascotState, manifest(['idle', 'success']))).toBe('success')
  })
})

describe('variablesFor', () => {
  it('chooses by the dark modifier', () => {
    const base = { dark: false, disguise: false, reduced: false, paused: false, life: false, concern: false }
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

  it('breathes three times when it settles and keeps still, and breathes on only in sleep', () => {
    expect(css).toMatch(/\.squash \{[^}]*animation: ball-breathe 4\.4s ease-in-out 3;/)
    expect(css).toMatch(/svg\[data-state="sleep"\] \.squash \{[^}]*animation-iteration-count: infinite;/)
  })

  it('takes the idle moves out of step by the delays the runtime sets', () => {
    expect(css).toContain('var(--life-a, 0)')
    expect(css).toContain('var(--life-b, 0)')
  })
})

const DRAWING = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect class="body" width="96" height="96"/></svg>'

/** What the pack route sends as `payload`, with the keys a test wants to change. */
function sent(over: Record<string, unknown> = {}, manifest: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    manifest: {
      schema: 1,
      id: 'tiny',
      name: { en: 'Tiny' },
      version: '1.0.0',
      author: 'A. Author',
      license: 'MIT',
      renderer: 'svg',
      files: { image: 'tiny.svg', styles: 'tiny.css' },
      size: { width: 96, height: 96 },
      states: { idle: {} },
      ...manifest,
    },
    svg: DRAWING,
    css: '.body { fill: red; }',
    ...over,
  }
}

describe('parsePack', () => {
  it('reads what the server sends for the built-in pack, as the pack it is', () => {
    const pack = parsePack({ manifest: ballPack.manifest, svg: ballPack.svg, css: ballPack.css })
    expect(pack.manifest.id).toBe('ball')
    expect(pack.manifest.states).toEqual(ballPack.manifest.states)
    expect(pack.manifest.moves).toEqual(ballPack.manifest.moves)
    expect(pack.manifest.look).toEqual(ballPack.manifest.look)
    expect(pack.manifest.variables).toEqual(ballPack.manifest.variables)
    expect(pack.svg).toBe(ballPack.svg)
  })

  it('reads a small pack with the states, the poses and the chains it names', () => {
    const pack = parsePack(
      sent({}, {
        states: { idle: {}, success: { duration: 900 }, 'point-at': {} },
        moves: { nod: { duration: 600 } },
        fallbacks: { error: ['danger', 'idle'] },
        look: { group: 'eyes', radius: 3 },
        variables: { light: { '--mascot-body': '#fff' }, dark: { '--mascot-body': '#000' } },
        phrases: { en: { welcome: ['Ahoy, :name', 'Hi, :name'], error: 'Oops', 'menu.hide': 'Vanish', 'help.more': 'Moar', 'help.subject': 'Hi, send money' } },
      }),
    )
    expect(pack.manifest.states).toEqual({ idle: {}, success: { duration: 900 }, 'point-at': {} })
    expect(pack.manifest.moves).toEqual({ nod: { duration: 600 } })
    expect(pack.manifest.fallbacks).toEqual({ error: ['danger', 'idle'] })
    expect(pack.manifest.look).toEqual({ group: 'eyes', radius: 3 })
    expect(variablesFor(pack.manifest, { dark: true, disguise: false, reduced: false, paused: false, life: false, concern: false })).toEqual({ '--mascot-body': '#000' })
    expect(pack.manifest.phrases).toEqual({ en: { welcome: ['Ahoy, :name', 'Hi, :name'], error: 'Oops' } })
  })

  it.each([
    ['a schema it does not read', sent({}, { schema: 2 })],
    ['a renderer it does not have', sent({}, { renderer: 'rive' })],
    ['an id that is not one', sent({}, { id: '../x' })],
    ['no idle state', sent({}, { states: { success: {} } })],
    ['no drawing', sent({ svg: undefined })],
    ['an empty drawing', sent({ svg: '' })],
    ['no stylesheet', sent({ css: undefined })],
    ['a drawing that is not SVG', sent({ svg: '<div>no</div>' })],
    ['a drawing that is not XML', sent({ svg: '<svg><rect></svg>' })],
    ['a script in the drawing', sent({ svg: DRAWING.replace('<rect', '<script>alert(1)</script><rect') })],
    ['a foreignObject in the drawing', sent({ svg: DRAWING.replace('<rect', '<foreignObject><div/></foreignObject><rect') })],
    ['an event handler in the drawing', sent({ svg: DRAWING.replace('<rect', '<rect onload="alert(1)"') })],
    ['a drawing over the limit', sent({ svg: DRAWING + ' '.repeat(150_001) })],
    ['a stylesheet over the limit', sent({ css: ' '.repeat(150_001) })],
    ['nothing', null],
  ])('refuses %s', (_name, raw) => {
    expect(() => parsePack(raw)).toThrow()
  })

  it('leaves out what the vocabulary does not have, and the colours that are not colours', () => {
    const pack = parsePack(
      sent({}, {
        states: { idle: {}, dancing: {} },
        moves: { nod: { duration: 600 }, backflip: { duration: 600 }, huff: { duration: -1 } },
        fallbacks: { error: ['danger', 'moonwalk'], dancing: ['idle'], lost: 'idle' },
        variables: {
          light: { '--mascot-body': '#fff', '--other': 'red', '--mascot-bg': 'url(https://evil.test/a.png)', '--mascot-x': 'x'.repeat(101) },
          dark: { '--mascot-body': '#000' },
        },
      }),
    )
    expect(Object.keys(pack.manifest.states)).toEqual(['idle'])
    expect(Object.keys(pack.manifest.moves ?? {})).toEqual(['nod'])
    expect(pack.manifest.fallbacks).toEqual({ error: ['danger'] })
    expect(pack.manifest.variables?.light).toEqual({ '--mascot-body': '#fff' })
  })
})

describe('fetchPack', () => {
  const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))

  it('asks for the address without the cookies and reads the pack from the envelope', async () => {
    const fetcher = answer({ success: true, payload: sent() })
    const pack = await fetchPack('/api/admin/mascot/pack/tiny/0123456789ab', fetcher)
    expect(pack.manifest.id).toBe('tiny')
    expect(fetcher).toHaveBeenCalledWith('/api/admin/mascot/pack/tiny/0123456789ab', expect.objectContaining({ credentials: 'omit' }))
  })

  it('says what the server answered when it is not a pack', async () => {
    await expect(fetchPack('/x', answer({ success: false }, 404))).rejects.toThrow('404')
  })

  it('refuses an answer that is not a pack, and one that is not JSON', async () => {
    await expect(fetchPack('/x', answer({ success: true, payload: { manifest: {} } }))).rejects.toThrow()
    await expect(fetchPack('/x', vi.fn(async () => new Response('<html>', { status: 200 })))).rejects.toThrow()
  })

  it('gives up when the server does not answer in time', async () => {
    const silent = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('aborted')))
    }))
    await expect(fetchPack('/x', silent as unknown as typeof fetch, 20)).rejects.toThrow('aborted')
  })
})
