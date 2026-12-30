/**
 * Two things of the panel stand over the mascot's place in a bottom corner: the
 * stack of toasts (a higher z-index; the "done" reaction arrives together with
 * a toast) and the bar of unsaved changes that sticks to the bottom of a page.
 * The mascot steps up while one of them is over its place, so that it never
 * covers a button the person is to press.
 */
export interface StackBox {
  left: number
  right: number
  top: number
  height: number
}

export interface MascotBox {
  left: number
  right: number
  /** Where the top edge stands with no lift applied. */
  top: number
  /** Where the bottom edge stands with no lift applied. */
  bottom: number
}

/** The distance, in pixels, the mascot must move up to stay clear of one obstacle. */
export function liftAbove(stack: StackBox, mascot: MascotBox, gap: number): number {
  if (stack.height <= 0) return 0
  if (stack.right <= mascot.left || stack.left >= mascot.right) return 0
  // A bar that lies in the flow of a short page, wholly above the mascot, is no obstacle.
  if (stack.top + stack.height <= mascot.top) return 0
  return Math.max(0, Math.ceil(mascot.bottom - (stack.top - gap)))
}

/** The distance that clears every obstacle at once. */
export function liftAboveAll(stacks: readonly StackBox[], mascot: MascotBox, gap: number): number {
  return stacks.reduce((lift, stack) => Math.max(lift, liftAbove(stack, mascot, gap)), 0)
}
