import type { Modifiers, MoveId, PlayState } from './Director'
import type { LoadedPack } from './pack'
import type { SeasonId } from './seasons'

/**
 * What a renderer can draw beyond a state. The host calls only what is claimed: a renderer without `moves` is never
 * asked for a pose, without `look` never for a gaze, without `seasons` never for a season. `variables` is the manifest's
 * theme variables: the renderer reads them from the pack in `setModifiers` (the light and the dark theme).
 */
export interface RendererCapabilities {
  look?: boolean
  moves?: boolean
  seasons?: boolean
  variables?: boolean
}

/**
 * The seam between the mascot and whatever draws it (PCK-13, ADR-009). The built-in SVG renderer is one side of it,
 * an adapter package's module (Lottie, say) is the other: its default export is `function createRenderer(): Renderer`.
 * The host owns the element, the bubble and the menu, a renderer owns only the character inside `parent`.
 */
export interface Renderer {
  readonly capabilities: Readonly<RendererCapabilities>
  /** Draws the pack into `parent`; throws when it cannot, and the host then shows the built-in character. */
  mount(parent: Element, pack: LoadedPack): void
  /** Draws a state. It is one the pack draws: the host has already put the stand-in of a state the pack lacks in its place. */
  play(state: PlayState): void
  /** The theme, the pause and the reduced motion, whenever one of them changes. */
  setModifiers(modifiers: Modifiers): void
  destroy(): void
  /** With `moves`: a short pose. With `moves` also the offsets that put the idle life of each person out of step. */
  move?(name: MoveId): void
  setLifeOffsets?(a: number, b: number): void
  /** With `look`: the direction of the gaze, -1..1 on both axes. */
  look?(x: number, y: number): void
  /** With `seasons`: the look of a season that is on, or null when none is. */
  setSeason?(id: SeasonId | null): void
}
