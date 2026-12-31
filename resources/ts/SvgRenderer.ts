import type { Modifiers, MoveId, PlayState } from './Director'
import { resolveState, variablesFor, type LoadedPack } from './pack'
import type { Renderer } from './Renderer'
import type { SeasonId } from './seasons'

/** No pose lasts longer than this, whatever the manifest says (docs/internal/mascot-pack.md, section 4). */
const MAX_MOVE_MS = 2000
/** The animation normally ends the pose; the timer only catches a pack whose CSS never ends it. */
const MOVE_SLACK_MS = 150

/**
 * Draws a pack's SVG. The image is parsed with DOMParser and its nodes are
 * moved in: no innerHTML, no script can run. Everything the pack's CSS needs
 * is put on the root <svg> as attributes and custom properties.
 */
export class SvgRenderer implements Renderer {
  readonly capabilities = { look: true, moves: true, seasons: true, variables: true } as const
  private svg: SVGSVGElement | null = null
  private pack: LoadedPack | null = null
  private current: PlayState | null = null
  private moveTimer: ReturnType<typeof setTimeout> | null = null

  mount(parent: Element, pack: LoadedPack): void {
    const doc = new DOMParser().parseFromString(pack.svg, 'image/svg+xml')
    const root = doc.documentElement
    if (root.localName !== 'svg' || doc.querySelector('parsererror') !== null) {
      throw new Error(`The pack "${pack.manifest.id}" has no readable SVG`)
    }

    const svg = document.importNode(root, true) as unknown as SVGSVGElement
    // The character is decoration: the button around it carries the label.
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('focusable', 'false')
    parent.replaceChildren(svg)

    // The end of a pose's animation takes the pose off; the other animations of the pack are endless or belong to the state.
    svg.addEventListener('animationend', () => this.endMove())

    this.svg = svg
    this.pack = pack
    this.current = null
  }

  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(state: PlayState): void {
    if (this.svg === null || this.pack === null) return
    const resolved = resolveState(state, this.pack.manifest)
    if (resolved === null || resolved === this.current) return
    this.current = resolved
    this.endMove()
    this.svg.setAttribute('data-state', resolved)
  }

  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(name: MoveId): void {
    const duration = this.pack?.manifest.moves?.[name]?.duration
    if (this.svg === null || typeof duration !== 'number' || !(duration > 0)) return
    this.endMove()
    this.svg.setAttribute('data-move', name)
    this.moveTimer = setTimeout(() => this.endMove(), Math.min(duration, MAX_MOVE_MS) + MOVE_SLACK_MS)
  }

  private endMove(): void {
    if (this.moveTimer !== null) clearTimeout(this.moveTimer)
    this.moveTimer = null
    this.svg?.removeAttribute('data-move')
  }

  setModifiers(modifiers: Modifiers): void {
    if (this.svg === null || this.pack === null) return
    const names = (Object.keys(modifiers) as Array<keyof Modifiers>).filter((name) => modifiers[name]).sort()
    this.svg.setAttribute('data-modifiers', names.join(' '))
    if (modifiers.paused || modifiers.reduced) this.endMove()
    for (const [name, value] of Object.entries(variablesFor(this.pack.manifest, modifiers))) {
      // CSSOM, not a style attribute: a strict Content-Security-Policy allows it.
      this.svg.style.setProperty(name, value)
    }
  }

  /** The offsets, in seconds, that put this person's idle life out of step with everybody else's (the pack uses them as animation delays). */
  setLifeOffsets(a: number, b: number): void {
    if (this.svg === null) return
    this.svg.style.setProperty('--life-a', a.toFixed(1))
    this.svg.style.setProperty('--life-b', b.toFixed(1))
  }

  /** The direction of the gaze, -1..1 on both axes. */
  look(x: number, y: number): void {
    if (this.svg === null || this.pack?.manifest.look === undefined) return
    this.svg.style.setProperty('--look-x', x.toFixed(2))
    this.svg.style.setProperty('--look-y', y.toFixed(2))
  }

  /** The look of a season, as `data-season` on the root; the pack's CSS draws it. */
  setSeason(id: SeasonId | null): void {
    if (this.svg === null) return
    if (id === null) this.svg.removeAttribute('data-season')
    else this.svg.setAttribute('data-season', id)
  }

  destroy(): void {
    this.endMove()
    this.svg?.remove()
    this.svg = null
    this.pack = null
    this.current = null
  }
}
