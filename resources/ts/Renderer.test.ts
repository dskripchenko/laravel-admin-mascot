import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineMascotElement, type MascotElement } from './MascotElement'
import { ballPack, type LoadedPack } from './pack'
import type { RendererCapabilities } from './Renderer'
import { stubRenderer, type StubRenderer } from './testkit'

const LABELS = {
  open: 'Mascot menu', pause: 'Pause', quiet: 'Quiet', dndHour: 'Hour', dndDay: 'Day', settings: 'Settings', hide: 'Hide',
  show: 'Show', hint: 'Hint', ask: 'Ask', search: 'Search', support: 'Support',
  notes: 'Notes',
}
const MODIFIERS = { disguise: false, dark: false, reduced: false, paused: false, life: false, concern: false }

function mountWith(
  capabilities: RendererCapabilities,
  pack: LoadedPack = ballPack,
): { element: MascotElement; stub: StubRenderer } {
  defineMascotElement()
  const stub = stubRenderer(capabilities)
  const element = document.createElement('admin-mascot') as MascotElement
  document.body.append(element)
  element.mount({
    pack,
    renderer: stub,
    corner: 'bottom-right',
    size: 'm',
    labels: LABELS,
    prefs: { quiet: false, paused: false, hidden: false },
  })
  return { element, stub }
}

/** Everything the host may ask of a renderer, in one go. */
function askForAll(element: MascotElement): void {
  element.render('thinking', MODIFIERS)
  element.move('nod')
  element.setLifeOffsets(3, 7)
  element.look(0.5, -0.5)
  element.setSeason('halloween')
  element.setSeason(null)
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0)
})

afterEach(() => document.body.replaceChildren())

describe('a renderer is asked to play only what the pack draws', () => {
  const small = (extra: object = {}): LoadedPack => ({
    ...ballPack,
    manifest: { ...ballPack.manifest, states: { idle: {}, success: { duration: 1500 } }, ...extra },
  })
  const played = (stub: StubRenderer): unknown[] => stub.calls.filter(([name]) => name === 'play').map(([, state]) => state)

  it('passes a state the pack draws as it is', () => {
    const { element, stub } = mountWith({}, small())
    element.render('success', MODIFIERS)
    expect(played(stub)).toEqual(['success'])
  })

  it('puts the stand-in of a state the pack lacks in its place, the default chain and the own chain of the pack', () => {
    const plain = mountWith({}, small())
    plain.element.render('shrug', MODIFIERS)
    expect(played(plain.stub)).toEqual(['idle'])

    const chained = mountWith({}, small({ states: { idle: {}, thinking: {} } }))
    chained.element.render('long-wait', MODIFIERS)
    expect(played(chained.stub)).toEqual(['thinking'])

    const own = mountWith({}, small({ fallbacks: { thinking: ['success'] } }))
    own.element.render('thinking', MODIFIERS)
    expect(played(own.stub)).toEqual(['success'])
  })

  it('does not call the renderer when nothing stands in for the state', () => {
    const noIdle = small({ states: { success: { duration: 1500 } } })
    const { element, stub } = mountWith({}, noIdle)
    element.render('thinking', MODIFIERS)
    expect(played(stub)).toEqual([])
  })
})
describe('the host and a renderer: only what is claimed is asked for (PCK-13)', () => {
  it('asks a renderer that claims everything for everything', () => {
    const { element, stub } = mountWith({ look: true, moves: true, seasons: true, variables: true })
    askForAll(element)
    expect(stub.names()).toEqual(
      expect.arrayContaining(['mount', 'play', 'setModifiers', 'move', 'setLifeOffsets', 'look', 'setSeason']),
    )
    expect(stub.calls.filter(([name]) => name === 'setSeason')).toEqual([['setSeason', 'halloween'], ['setSeason', null]])
  })

  it('asks a renderer that claims nothing only to mount, play, take the modifiers and leave', () => {
    const { element, stub } = mountWith({})
    askForAll(element)
    element.destroy()
    expect(new Set(stub.names())).toEqual(new Set(['mount', 'play', 'setModifiers', 'destroy']))
  })

  it('asks a renderer that claims only the poses for the poses and the offsets, and for no gaze and no season', () => {
    const { element, stub } = mountWith({ moves: true })
    askForAll(element)
    expect(new Set(stub.names())).toEqual(new Set(['mount', 'play', 'setModifiers', 'move', 'setLifeOffsets']))
  })

  it('shows the season on the host only for a renderer that can draw it', () => {
    const plain = mountWith({})
    plain.element.setSeason('halloween')
    expect(plain.element.hasAttribute('data-season')).toBe(false)

    const festive = mountWith({ seasons: true })
    festive.element.setSeason('halloween')
    expect(festive.element.getAttribute('data-season')).toBe('halloween')
    festive.element.setSeason(null)
    expect(festive.element.hasAttribute('data-season')).toBe(false)
  })

  it('draws with the renderer it was given, and leaves nothing of the built-in one', () => {
    const { element } = mountWith({})
    expect(element.shadowRoot?.querySelector('[data-stub="ball"]')).not.toBeNull()
    expect(element.shadowRoot?.querySelector('svg')).toBeNull()
  })

  it('draws with the built-in SVG renderer when none is given', () => {
    defineMascotElement()
    const element = document.createElement('admin-mascot') as MascotElement
    document.body.append(element)
    element.mount({ pack: ballPack, corner: 'bottom-right', size: 'm', labels: LABELS, prefs: { quiet: false, paused: false, hidden: false } })
    element.setSeason('halloween')
    expect(element.shadowRoot?.querySelector('svg')?.getAttribute('data-season')).toBe('halloween')
    element.setSeason(null)
    expect(element.shadowRoot?.querySelector('svg')?.hasAttribute('data-season')).toBe(false)
  })
})
