import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ballPack, type LoadedPack } from './pack'
import { SvgRenderer } from './SvgRenderer'

const modifiers = { disguise: false, dark: false, reduced: false, paused: false, life: false, concern: false }

function mounted(pack: LoadedPack = ballPack): { renderer: SvgRenderer; svg: SVGSVGElement } {
  const parent = document.createElement('div')
  document.body.append(parent)
  const renderer = new SvgRenderer()
  renderer.mount(parent, pack)
  return { renderer, svg: parent.querySelector('svg') as SVGSVGElement }
}

const withMoves = (moves: LoadedPack['manifest']['moves']): LoadedPack => ({ ...ballPack, manifest: { ...ballPack.manifest, moves } })

beforeEach(() => vi.useFakeTimers())

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

describe('SvgRenderer: the poses', () => {
  it('puts the pose on the root and takes it off when it ends', () => {
    const { renderer, svg } = mounted()
    renderer.move('yawn')
    expect(svg.getAttribute('data-move')).toBe('yawn')
    vi.advanceTimersByTime(1500)
    expect(svg.getAttribute('data-move')).toBe('yawn')
    vi.advanceTimersByTime(200)
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('takes the pose off when its animation ends, before the timer', () => {
    const { renderer, svg } = mounted()
    renderer.move('huff')
    svg.dispatchEvent(new Event('animationend'))
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('skips a pose the pack did not declare', () => {
    const { renderer, svg } = mounted(withMoves({ nod: { duration: 900 } }))
    renderer.move('yawn')
    expect(svg.hasAttribute('data-move')).toBe(false)
    renderer.move('nod')
    expect(svg.getAttribute('data-move')).toBe('nod')
  })

  it('skips every pose for a pack that has none, as the packs of the first release', () => {
    const { renderer, svg } = mounted(withMoves(undefined))
    renderer.move('yawn')
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('does not trust a duration that is not a positive number', () => {
    for (const duration of [0, -5, Number.NaN]) {
      const { renderer, svg } = mounted(withMoves({ yawn: { duration } }))
      renderer.move('yawn')
      expect(svg.hasAttribute('data-move')).toBe(false)
    }
  })

  it('ends a pose of a pack whose CSS never does, and no later than two seconds and a little', () => {
    const { renderer, svg } = mounted(withMoves({ yawn: { duration: 60_000 } }))
    renderer.move('yawn')
    vi.advanceTimersByTime(2100)
    expect(svg.getAttribute('data-move')).toBe('yawn')
    vi.advanceTimersByTime(100)
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('replaces a pose with the next one and counts the time from the next', () => {
    const { renderer, svg } = mounted()
    renderer.move('yawn')
    vi.advanceTimersByTime(1000)
    renderer.move('nod')
    expect(svg.getAttribute('data-move')).toBe('nod')
    vi.advanceTimersByTime(900)
    expect(svg.getAttribute('data-move')).toBe('nod')
    vi.advanceTimersByTime(200)
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('drops the pose when the state changes, or the person pauses or asks for less motion', () => {
    const { renderer, svg } = mounted()
    renderer.play('idle')
    renderer.move('stretch')
    renderer.play('sleep')
    expect(svg.hasAttribute('data-move')).toBe(false)

    renderer.move('stretch')
    renderer.setModifiers({ ...modifiers, paused: true })
    expect(svg.hasAttribute('data-move')).toBe(false)

    renderer.move('stretch')
    renderer.setModifiers({ ...modifiers, reduced: true })
    expect(svg.hasAttribute('data-move')).toBe(false)
  })

  it('keeps a pose through a change of modifiers that has nothing to do with motion', () => {
    const { renderer, svg } = mounted()
    renderer.move('stretch')
    renderer.setModifiers({ ...modifiers, dark: true, life: true })
    expect(svg.getAttribute('data-move')).toBe('stretch')
  })

  it('leaves no timer behind when it is destroyed', () => {
    const { renderer } = mounted()
    renderer.move('yawn')
    renderer.destroy()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('SvgRenderer: the life', () => {
  it('names the modifiers on the root, the life among them', () => {
    const { renderer, svg } = mounted()
    renderer.setModifiers({ ...modifiers, life: true, dark: true })
    expect(svg.getAttribute('data-modifiers')).toBe('dark life')
  })

  it('sets the two delays that put one person\'s life out of step with the next one\'s', () => {
    const { renderer, svg } = mounted()
    renderer.setLifeOffsets(12.34, 56.78)
    expect(svg.style.getPropertyValue('--life-a')).toBe('12.3')
    expect(svg.style.getPropertyValue('--life-b')).toBe('56.8')
  })
})
