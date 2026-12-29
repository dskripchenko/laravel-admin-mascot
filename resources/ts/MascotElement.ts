import { baseCss } from './baseCss'
import type { Corner, Size } from './config'
import type { MascotState, Modifiers } from './Director'
import type { MenuItemSpec } from './menuItems'
import { SvgRenderer } from './SvgRenderer'
import type { LoadedPack } from './pack'
import type { Prefs } from './storage'

export const MASCOT_TAG = 'admin-mascot'

export type MenuAction = 'pause' | 'quiet' | 'hide' | 'show'

export interface MascotLabels {
  open: string
  pause: string
  quiet: string
  hide: string
  show: string
}

export interface MountOptions {
  pack: LoadedPack
  corner: Corner
  size: Size
  labels: MascotLabels
  prefs: Prefs
  /** The project's own items, drawn above the built-in ones. */
  items?: readonly MenuItemSpec[]
}

function applyStyles(root: ShadowRoot, sheets: string[]): void {
  // A constructed stylesheet is not subject to the page's style-src, unlike a
  // <style> element, so it works under a strict Content-Security-Policy too.
  if ('adoptedStyleSheets' in root && typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype) {
    root.adoptedStyleSheets = sheets.map((css) => {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(css)
      return sheet
    })
    return
  }
  for (const css of sheets) {
    const style = document.createElement('style')
    style.textContent = css
    root.append(style)
  }
}

/**
 * The overlay: the character, a bubble and a small menu, in an open shadow
 * root. The host carries what a test needs to read: `data-testid="mascot"`,
 * `data-state` (what the Director chose) and `data-modifiers`.
 */
export class MascotElement extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction: ((action: MenuAction) => void) | null = null

  /** Called with the id of a project item of the "event" kind. */
  onSelect: ((id: string) => void) | null = null

  readonly #renderer = new SvgRenderer()
  #trigger: HTMLButtonElement | null = null
  #character: HTMLElement | null = null
  #bubble: HTMLElement | null = null
  #menu: HTMLElement | null = null
  #restore: HTMLButtonElement | null = null
  #pause: HTMLButtonElement | null = null
  #quiet: HTMLButtonElement | null = null
  #bubbleTimer: ReturnType<typeof setTimeout> | null = null
  #lift = 0
  #outside: ((event: PointerEvent) => void) | null = null

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  mount(options: MountOptions): void {
    const shadow = this.shadowRoot as ShadowRoot
    shadow.replaceChildren()
    applyStyles(shadow, [baseCss, options.pack.css])

    this.setAttribute('data-testid', 'mascot')
    this.setAttribute('data-corner', options.corner)
    this.setAttribute('data-size', options.size)
    this.setAttribute('data-state', 'idle')
    this.setAttribute('data-modifiers', '')

    const root = document.createElement('div')
    root.className = 'root'

    const bubble = document.createElement('div')
    bubble.className = 'bubble'
    bubble.setAttribute('role', 'status')
    bubble.setAttribute('aria-live', 'polite')
    bubble.setAttribute('data-testid', 'mascot-bubble')

    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'trigger'
    trigger.setAttribute('data-testid', 'mascot-menu-button')
    trigger.setAttribute('aria-haspopup', 'menu')
    trigger.setAttribute('aria-expanded', 'false')
    trigger.setAttribute('aria-label', options.labels.open)
    trigger.addEventListener('click', () => this.#toggleMenu())

    const character = document.createElement('div')
    character.className = 'character'
    character.setAttribute('data-testid', 'mascot-character')
    trigger.append(character)

    const menu = document.createElement('div')
    menu.className = 'menu'
    menu.setAttribute('role', 'menu')
    menu.setAttribute('data-testid', 'mascot-menu')
    menu.hidden = true
    menu.addEventListener('keydown', (event) => this.#onMenuKey(event))

    const pause = this.#item(options.labels.pause, 'mascot-menu-pause', 'menuitemcheckbox', 'pause')
    const quiet = this.#item(options.labels.quiet, 'mascot-menu-quiet', 'menuitemcheckbox', 'quiet')
    const hide = this.#item(options.labels.hide, 'mascot-menu-hide', 'menuitem', 'hide')
    menu.append(pause, quiet, hide)

    const restore = document.createElement('button')
    restore.type = 'button'
    restore.className = 'restore'
    restore.hidden = true
    restore.setAttribute('data-testid', 'mascot-restore')
    restore.setAttribute('aria-label', options.labels.show)
    restore.addEventListener('click', () => this.onAction?.('show'))

    root.append(bubble, trigger, menu, restore)
    shadow.append(root)

    this.#trigger = trigger
    this.#character = character
    this.#bubble = bubble
    this.#menu = menu
    this.#restore = restore
    this.#pause = pause
    this.#quiet = quiet

    this.#renderer.mount(character, options.pack)
    this.setPrefs(options.prefs)
    this.setItems(options.items ?? [])

    // One frame later, so the opacity transition has something to start from.
    requestAnimationFrame(() => root.setAttribute('data-ready', ''))
  }

  render(state: MascotState, modifiers: Modifiers): void {
    this.setAttribute('data-state', state)
    const names = (Object.keys(modifiers) as Array<keyof Modifiers>).filter((name) => modifiers[name]).sort()
    this.setAttribute('data-modifiers', names.join(' '))
    this.#renderer.play(state)
    this.#renderer.setModifiers(modifiers)
  }

  /** Moves the character up by this many pixels, away from the toast stack. */
  setLift(px: number): void {
    this.#lift = px
    this.style.setProperty('--mascot-lift', `${px}px`)
  }

  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox(): { left: number; right: number; bottom: number } | null {
    if (!(this.getAttribute('data-corner') ?? '').startsWith('bottom')) return null
    const rect = this.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return null
    return { left: rect.left, right: rect.right, bottom: rect.bottom + this.#lift }
  }

  look(x: number, y: number): void {
    this.#renderer.look(x, y)
  }

  /** The middle of the character on the screen, for the gaze. */
  center(): { x: number; y: number } | null {
    const rect = this.#character?.getBoundingClientRect()
    if (rect === undefined || (rect.width === 0 && rect.height === 0)) return null
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }

  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(items: readonly MenuItemSpec[]): void {
    const menu = this.#menu
    if (menu === null) return
    for (const node of Array.from(menu.querySelectorAll('[data-custom]'))) node.remove()
    if (items.length === 0) return

    const separator = document.createElement('div')
    separator.className = 'separator'
    separator.setAttribute('role', 'separator')
    separator.setAttribute('data-custom', '')
    separator.setAttribute('data-testid', 'mascot-menu-separator')
    menu.prepend(...items.map((item) => this.#customItem(item)), separator)
  }

  setPrefs(prefs: Prefs): void {
    this.#pause?.setAttribute('aria-checked', String(prefs.paused))
    this.#quiet?.setAttribute('aria-checked', String(prefs.quiet))
    this.toggleAttribute('data-hidden', prefs.hidden)
    if (this.#trigger !== null) this.#trigger.hidden = prefs.hidden
    if (this.#restore !== null) this.#restore.hidden = !prefs.hidden
    if (prefs.hidden) {
      this.closeMenu()
      this.#clearBubble()
    }
  }

  /** One bubble at a time; the text is set as text, never as markup. */
  say(text: string, ttlMs = 4500): void {
    if (this.#bubble === null || this.hasAttribute('data-hidden')) return
    if (this.#bubbleTimer !== null) clearTimeout(this.#bubbleTimer)
    this.#bubble.textContent = text
    this.#bubble.setAttribute('data-visible', '')
    this.#bubbleTimer = setTimeout(() => this.#clearBubble(), ttlMs)
  }

  closeMenu(restoreFocus = false): void {
    if (this.#menu === null || this.#menu.hidden) return
    this.#menu.hidden = true
    this.#trigger?.setAttribute('aria-expanded', 'false')
    if (this.#outside !== null) document.removeEventListener('pointerdown', this.#outside, true)
    this.#outside = null
    if (restoreFocus) this.#trigger?.focus()
  }

  destroy(): void {
    this.closeMenu()
    this.#clearBubble()
    this.#renderer.destroy()
    this.remove()
  }

  #item(label: string, testId: string, role: string, action: MenuAction): HTMLButtonElement {
    const item = document.createElement('button')
    item.type = 'button'
    item.className = 'item'
    item.setAttribute('role', role)
    item.setAttribute('data-testid', testId)
    item.textContent = label
    item.addEventListener('click', () => {
      this.onAction?.(action)
      if (action === 'hide') this.closeMenu()
    })
    return item
  }

  /** A link when the item has an address, a button that reports its id otherwise. */
  #customItem(spec: MenuItemSpec): HTMLElement {
    const item = document.createElement(spec.href !== null ? 'a' : 'button')
    item.className = 'item'
    item.setAttribute('role', 'menuitem')
    item.setAttribute('data-custom', '')
    item.setAttribute('data-testid', `mascot-menu-item-${spec.id}`)
    // Text, never markup: the label came in the page's source.
    item.textContent = spec.label

    if (item instanceof HTMLAnchorElement && spec.href !== null) {
      item.href = spec.href
      if (spec.newTab) {
        item.target = '_blank'
        item.rel = 'noopener noreferrer'
      }
      // A same-tab link leaves the page, so the focus only returns after a new tab.
      item.addEventListener('click', () => this.closeMenu(spec.newTab))
    } else if (item instanceof HTMLButtonElement) {
      item.type = 'button'
      item.addEventListener('click', () => {
        this.closeMenu(true)
        this.onSelect?.(spec.id)
      })
    }
    return item
  }

  #items(): HTMLElement[] {
    return Array.from(this.#menu?.querySelectorAll<HTMLElement>('.item') ?? [])
  }

  #toggleMenu(): void {
    if (this.#menu === null) return
    if (!this.#menu.hidden) {
      this.closeMenu()
      return
    }
    this.#clearBubble()
    this.#menu.hidden = false
    this.#trigger?.setAttribute('aria-expanded', 'true')
    this.#items()[0]?.focus()

    this.#outside = (event) => {
      if (!event.composedPath().includes(this)) this.closeMenu()
    }
    document.addEventListener('pointerdown', this.#outside, true)
  }

  #onMenuKey(event: KeyboardEvent): void {
    const items = this.#items()
    const current = this.shadowRoot?.activeElement as HTMLElement | null
    const index = items.indexOf(current as HTMLElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      this.closeMenu(true)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    } else if (event.key === ' ' && current instanceof HTMLAnchorElement) {
      // A link answers Enter by itself; a menu item answers Space too.
      event.preventDefault()
      current.click()
    } else if (event.key === 'Tab') {
      this.closeMenu()
    }
  }

  #clearBubble(): void {
    if (this.#bubbleTimer !== null) clearTimeout(this.#bubbleTimer)
    this.#bubbleTimer = null
    this.#bubble?.removeAttribute('data-visible')
  }
}

export function defineMascotElement(): void {
  if (customElements.get(MASCOT_TAG) === undefined) customElements.define(MASCOT_TAG, MascotElement)
}
