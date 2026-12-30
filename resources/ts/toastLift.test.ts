import { describe, expect, it } from 'vitest'
import { liftAbove, liftAboveAll } from './toastLift'

const mascot = { left: 936, right: 1008, top: 612, bottom: 684 }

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

  it('steps above a bar that sticks to the bottom and runs under the mascot', () => {
    // A 56px bar at the very bottom: its top is at 640, the mascot must end at 632.
    expect(liftAbove({ left: 200, right: 1000, top: 640, height: 56 }, mascot, 8)).toBe(52)
  })

  it('does not move for a bar that lies wholly above the mascot', () => {
    expect(liftAbove({ left: 200, right: 1000, top: 100, height: 56 }, mascot, 8)).toBe(0)
  })

  it('never moves down', () => {
    expect(liftAbove({ left: 600, right: 1000, top: 900, height: 20 }, mascot, 8)).toBe(0)
  })
})

describe('liftAboveAll', () => {
  it('is zero with nothing in the way', () => {
    expect(liftAboveAll([], mascot, 8)).toBe(0)
  })

  it('clears the highest obstacle', () => {
    const toasts = { left: 600, right: 1000, top: 560, height: 120 }
    const bar = { left: 200, right: 1000, top: 640, height: 56 }
    expect(liftAboveAll([bar], mascot, 8)).toBe(52)
    expect(liftAboveAll([toasts, bar], mascot, 8)).toBe(liftAbove(toasts, mascot, 8))
  })
})
