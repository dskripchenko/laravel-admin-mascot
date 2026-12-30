import type { MascotState, Modifiers } from './Director'
import { resolveState, variablesFor, type LoadedPack } from './pack'

/**
 * Draws a pack's SVG. The image is parsed with DOMParser and its nodes are
 * moved in: no innerHTML, no script can run. Everything the pack's CSS needs
 * is put on the root <svg> as attributes and custom properties.
 */
export class SvgRenderer {
  readonly capabilities = { look: true } as const
  private svg: SVGSVGElement | null = null
  private pack: LoadedPack | null = null
  private current: MascotState | null = null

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

    this.svg = svg
    this.pack = pack
    this.current = null
  }

  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(state: MascotState): void {
    if (this.svg === null || this.pack === null) return
    const resolved = resolveState(state, this.pack.manifest)
    if (resolved === null || resolved === this.current) return
    this.current = resolved
    this.svg.setAttribute('data-state', resolved)
  }

  setModifiers(modifiers: Modifiers): void {
    if (this.svg === null || this.pack === null) return
    const names = (Object.keys(modifiers) as Array<keyof Modifiers>).filter((name) => modifiers[name]).sort()
    this.svg.setAttribute('data-modifiers', names.join(' '))
    for (const [name, value] of Object.entries(variablesFor(this.pack.manifest, modifiers))) {
      // CSSOM, not a style attribute: a strict Content-Security-Policy allows it.
      this.svg.style.setProperty(name, value)
    }
  }

  /** The direction of the gaze, -1..1 on both axes. */
  look(x: number, y: number): void {
    if (this.svg === null || this.pack?.manifest.look === undefined) return
    this.svg.style.setProperty('--look-x', x.toFixed(2))
    this.svg.style.setProperty('--look-y', y.toFixed(2))
  }

  destroy(): void {
    this.svg?.remove()
    this.svg = null
    this.pack = null
    this.current = null
  }
}
