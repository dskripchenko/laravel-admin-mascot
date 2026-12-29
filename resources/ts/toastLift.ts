/**
 * The panel stacks its toasts in the bottom corner, above the mascot (a higher
 * z-index), and the "done" reaction arrives together with a toast. The mascot
 * therefore steps up while a stack stands over its place.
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
  /** Where the bottom edge stands with no lift applied. */
  bottom: number
}

/** The distance, in pixels, the mascot must move up to stay clear of the stack. */
export function liftAbove(stack: StackBox, mascot: MascotBox, gap: number): number {
  if (stack.height <= 0) return 0
  if (stack.right <= mascot.left || stack.left >= mascot.right) return 0
  return Math.max(0, Math.ceil(mascot.bottom - (stack.top - gap)))
}
