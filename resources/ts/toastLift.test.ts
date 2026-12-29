import { describe, expect, it } from 'vitest'
import { liftAbove } from './toastLift'

const mascot = { left: 936, right: 1008, bottom: 684 }

describe('liftAbove', () => {
  it('does not move for an empty stack', () => {
    expect(liftAbove({ left: 600, right: 1000, top: 676, height: 0 }, mascot, 8)).toBe(0)
  })

  it('steps above a stack that stands over the mascot', () => {
    // One 64px toast: the stack top is at 612, the mascot must end at 604.
    expect(liftAbove({ left: 600, right: 1000, top: 612, height: 64 }, mascot, 8)).toBe(80)
  })

  it('grows with the stack', () => {
    const one = liftAbove({ left: 600, right: 1000, top: 612, height: 64 }, mascot, 8)
    const two = liftAbove({ left: 600, right: 1000, top: 540, height: 136 }, mascot, 8)
    expect(two).toBeGreaterThan(one)
  })

  it('stays put when the stack is elsewhere', () => {
    expect(liftAbove({ left: 16, right: 416, top: 612, height: 64 }, mascot, 8)).toBe(0)
  })

  it('never moves down', () => {
    expect(liftAbove({ left: 600, right: 1000, top: 100, height: 64 }, mascot, 8)).toBe(592)
    expect(liftAbove({ left: 600, right: 1000, top: 900, height: 20 }, mascot, 8)).toBe(0)
  })
})
