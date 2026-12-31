import { buildAsk, type AskAction, type AskForm, type AskSpec, type AskView } from './askCard'
import { baseCss } from './baseCss'
import type { Corner, Size } from './config'
import { PRIORITY, type MascotState, type Modifiers, type MoveId, type PlayState } from './Director'
import type { Box } from './help'
import type { MenuItemSpec } from './menuItems'
import { resolveState, type LoadedPack } from './pack'
import type { PrefsView } from './prefs'
import type { Renderer } from './Renderer'
import type { SeasonId } from './seasons'
import { SvgRenderer } from './SvgRenderer'

export const MASCOT_TAG = 'admin-mascot'

/** Three clicks within this long are a series (R-26). */
const POKE_WINDOW_MS = 1500
const POKE_CLICKS = 3
/** A press that moves farther than this many pixels is a drag, not a click. */
const DRAG_THRESHOLD_PX = 6
/** How long the character glides into its corner after a drop; the stylesheet holds the same number. */
const SETTLE_MS = 200
/** The ring stands this far outside the element it points at. */
const RING_PAD_PX = 4
/** The character points only from a state of this priority or a lower one: a danger or an error is not put aside for a hint. */
const POINT_FROM_PRIORITY = 8
/** The items that close the menu when they are picked: they open something else, or take the character away. */
const CLOSING: ReadonlySet<MenuAction> = new Set<MenuAction>(['hide', 'dnd-hour', 'dnd-day', 'hint', 'ask', 'search', 'support', 'notes'])

/** The press on the character that may become a drag. */
interface Press {
  pointer: number
  x: number
  y: number
  dragging: boolean
  /** Where the host stood when the drag began. */
  box: DOMRect | null
  /** How far the character has been taken from there, kept inside the window. */
  dx: number
  dy: number
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), Math.max(low, high))
}

/** The corner of the window nearest to a point: the window is cut in four. */
function nearestCorner(x: number, y: number): Corner {
  const page = document.documentElement
  const bottom = y >= page.clientHeight / 2
  const right = x >= page.clientWidth / 2
  if (bottom) return right ? 'bottom-right' : 'bottom-left'
  return right ? 'top-right' : 'top-left'
}

export type MenuAction = 'pause' | 'quiet' | 'dnd-hour' | 'dnd-day' | 'hide' | 'show' | 'hint' | 'ask' | 'search' | 'support' | 'notes'

export interface MascotLabels {
  open: string
  pause: string
  quiet: string
  dndHour: string
  dndDay: string
  settings: string
  hide: string
  show: string
  hint: string
  ask: string
  search: string
  support: string
  notes: string
}

/** What the menu may offer this person: some items make no sense for a guest or on a locked panel. */
export interface Capabilities {
  quiet: boolean
  dnd: boolean
  /** The address of the person's own "Mascot" screen, or null when there is none to open. */
  settingsHref: string | null
  /** The screen has a hint for this person. */
  hint?: boolean
  /** The person may ask the language model a question. */
  ask?: boolean
  /** The panel's search can be opened. */
  search?: boolean
  /** The label of the item that leads to the support, or null when the project has none. */
  support?: string | null
  /** The person has notes (NTE-09). */
  notes?: boolean
}

/**
 * A card of the help: a hint with a link, or the window in which the person chooses what goes to the support. It is
 * not a modal window: the page behind it keeps working. Every text is set as text.
 */
export interface CardSpec {
  title: string
  text?: string
  /** The question to the language model: a field, a button, and a place the answer is shown in (`showAsk`). */
  ask?: AskSpec
  /** "More": the page that tells the rest. */
  link?: { href: string; label: string; external: boolean }
  /** The window of the consent: what can go along, listed before the person chooses, and the two ways on. */
  consent?: {
    text: string
    details: ReadonlyArray<{ label: string; value: string }>
    attach: { href: string; label: string }
    plain: { href: string; label: string }
    external: boolean
  }
  /** A card whose content is made by someone else (the notes module): it fills the node it is given. */
  body?: (node: HTMLElement) => void
  /** The card is the person's own work place, not a help: a reminder may come while it is open, and a new page leaves it. */
  own?: boolean
  closeLabel: string
}

export interface MountOptions {
  pack: LoadedPack
  /** What draws the pack: the built-in SVG renderer when none is given. The element owns it from here on and destroys it. */
  renderer?: Renderer
  corner: Corner
  size: Size
  labels: MascotLabels
  prefs: PrefsView
  capabilities?: Capabilities
  /** The project's own items, drawn above the built-in ones. */
  items?: readonly MenuItemSpec[]
  /** More stylesheets for the shadow root (the notes module's). */
  styles?: readonly string[]
}

function applyStyles(root: ShadowRoot, sheets: readonly string[]): void {
  // A constructed stylesheet is not subject to the page's style-src, unlike a
  // <style> element, so it works under a strict Content-Security-Policy too.
  if ('adoptedStyleSheets' in root && typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype) {
    root.adoptedStyleSheets = [
      ...root.adoptedStyleSheets,
      ...sheets.map((css) => {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(css)
        return sheet
      }),
    ]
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

  /** Called with the corner the person dropped the character at, when it is another than the one it stood in. */
  onMove: ((corner: Corner) => void) | null = null

  /** Called with the id of a project item of the "event" kind. */
  onSelect: ((id: string) => void) | null = null

  /** Called when one of the element's own handlers throws; without it the error goes on to the page. */
  onError: ((error: unknown) => void) | null = null

  /** Called once for a series of three clicks on the character; only while the series is counted (setPoke). */
  onPoke: (() => void) | null = null

  /** Called when the card of the help is gone, whatever closed it. */
  onCardClose: (() => void) | null = null

  #renderer: Renderer = new SvgRenderer()
  #pack: LoadedPack | null = null
  #root: HTMLElement | null = null
  #trigger: HTMLButtonElement | null = null
  #corner: Corner = 'bottom-right'
  #draggable = false
  #press: Press | null = null
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #swallowClick = false
  #settleTimer: ReturnType<typeof setTimeout> | null = null
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  readonly #refuseNativeDrag = (event: Event): void => event.preventDefault()
  #character: HTMLElement | null = null
  #bubble: HTMLElement | null = null
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #notice: HTMLElement | null = null
  #chatter: HTMLElement | null = null
  #clicks: number[] = []
  #counting = false
  #menu: HTMLElement | null = null
  #restore: HTMLButtonElement | null = null
  #pause: HTMLButtonElement | null = null
  #quiet: HTMLButtonElement | null = null
  #dndHour: HTMLButtonElement | null = null
  #dndDay: HTMLButtonElement | null = null
  #settings: HTMLAnchorElement | null = null
  #hint: HTMLButtonElement | null = null
  #ask: HTMLButtonElement | null = null
  #askForm: AskForm | null = null
  #search: HTMLButtonElement | null = null
  #support: HTMLButtonElement | null = null
  #notes: HTMLButtonElement | null = null
  #helpDivider: HTMLElement | null = null
  #card: HTMLElement | null = null
  #cardOwn = false
  #layer: HTMLElement | null = null
  #ring: HTMLElement | null = null
  #state: MascotState = 'idle'
  #pointing = false
  #bubbleTimer: ReturnType<typeof setTimeout> | null = null
  #outside: ((event: PointerEvent) => void) | null = null

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  mount(options: MountOptions): void {
    const shadow = this.shadowRoot as ShadowRoot
    shadow.replaceChildren()
    // A character drawn again starts from its own sheets: the ones added later (addStyles) come with the options.
    if ('adoptedStyleSheets' in shadow) shadow.adoptedStyleSheets = []
    applyStyles(shadow, [baseCss, options.pack.css, ...(options.styles ?? [])])
    if (options.renderer !== undefined) this.#renderer = options.renderer
    this.#pack = options.pack

    this.setAttribute('data-testid', 'mascot')
    this.setCorner(options.corner)
    this.setAttribute('data-size', options.size)
    this.setAttribute('data-state', 'idle')
    this.setAttribute('data-modifiers', '')

    const root = document.createElement('div')
    root.className = 'root'

    const bubble = document.createElement('div')
    bubble.className = 'bubble'
    bubble.setAttribute('data-testid', 'mascot-bubble')
    // Two lines, one live region and one without a role: the remarks of the character are decoration, and a screen reader must not read them.
    const notice = document.createElement('span')
    notice.setAttribute('role', 'status')
    notice.setAttribute('aria-live', 'polite')
    notice.setAttribute('data-testid', 'mascot-bubble-notice')
    const chatter = document.createElement('span')
    chatter.setAttribute('aria-hidden', 'true')
    chatter.setAttribute('data-testid', 'mascot-bubble-chatter')
    bubble.append(notice, chatter)

    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'trigger'
    trigger.setAttribute('data-testid', 'mascot-menu-button')
    trigger.setAttribute('aria-haspopup', 'menu')
    trigger.setAttribute('aria-expanded', 'false')
    trigger.setAttribute('aria-label', options.labels.open)
    trigger.addEventListener('click', this.#safe((event: MouseEvent) => this.#onClick(event)))
    trigger.addEventListener('pointerdown', this.#safe((event: PointerEvent) => this.#onPress(event)))
    trigger.addEventListener('pointermove', this.#safe((event: PointerEvent) => this.#onDrag(event)))
    trigger.addEventListener('pointerup', this.#safe((event: PointerEvent) => this.#onRelease(event, true)))
    trigger.addEventListener('pointercancel', this.#safe((event: PointerEvent) => this.#onRelease(event, false)))

    const character = document.createElement('div')
    character.className = 'character'
    character.setAttribute('data-testid', 'mascot-character')
    trigger.append(character)

    const menu = document.createElement('div')
    menu.className = 'menu'
    menu.setAttribute('role', 'menu')
    menu.setAttribute('data-testid', 'mascot-menu')
    menu.hidden = true
    menu.addEventListener('keydown', this.#safe((event: KeyboardEvent) => this.#onMenuKey(event)))

    const hint = this.#item(options.labels.hint, 'mascot-menu-hint', 'menuitem', 'hint')
    const ask = this.#item(options.labels.ask, 'mascot-menu-ask', 'menuitem', 'ask')
    const search = this.#item(options.labels.search, 'mascot-menu-search', 'menuitem', 'search')
    const support = this.#item(options.labels.support, 'mascot-menu-support', 'menuitem', 'support')
    const notes = this.#item(options.labels.notes, 'mascot-menu-notes', 'menuitem', 'notes')
    const helpDivider = document.createElement('div')
    helpDivider.className = 'separator'
    helpDivider.setAttribute('role', 'separator')
    helpDivider.setAttribute('data-testid', 'mascot-menu-separator-help')
    const pause = this.#item(options.labels.pause, 'mascot-menu-pause', 'menuitemcheckbox', 'pause')
    const quiet = this.#item(options.labels.quiet, 'mascot-menu-quiet', 'menuitemcheckbox', 'quiet')
    const dndHour = this.#item(options.labels.dndHour, 'mascot-menu-dnd-hour', 'menuitem', 'dnd-hour')
    const dndDay = this.#item(options.labels.dndDay, 'mascot-menu-dnd-day', 'menuitem', 'dnd-day')
    const settings = document.createElement('a')
    settings.className = 'item'
    settings.setAttribute('role', 'menuitem')
    settings.setAttribute('data-testid', 'mascot-menu-settings')
    settings.textContent = options.labels.settings
    // The link leaves the page, so the menu only needs to close; the focus goes with the new page.
    settings.addEventListener('click', this.#safe(() => this.closeMenu()))
    const hide = this.#item(options.labels.hide, 'mascot-menu-hide', 'menuitem', 'hide')
    menu.append(hint, ask, search, support, notes, helpDivider, pause, quiet, dndHour, dndDay, settings, hide)

    const restore = document.createElement('button')
    restore.type = 'button'
    restore.className = 'restore'
    restore.hidden = true
    restore.setAttribute('data-testid', 'mascot-restore')
    restore.setAttribute('aria-label', options.labels.show)
    restore.addEventListener('click', this.#safe(() => this.onAction?.('show')))

    // The badge of the mood of the system (R-21): the host draws it for every pack, a pack may add its own drawing to it.
    const badge = document.createElement('span')
    badge.className = 'badge'
    badge.setAttribute('aria-hidden', 'true')
    badge.setAttribute('data-testid', 'mascot-concern')

    root.append(bubble, trigger, badge, menu, restore)
    shadow.append(root)

    this.#root = root
    this.#trigger = trigger
    this.#character = character
    this.#bubble = bubble
    this.#notice = notice
    this.#chatter = chatter
    this.#menu = menu
    this.#restore = restore
    this.#pause = pause
    this.#quiet = quiet
    this.#dndHour = dndHour
    this.#dndDay = dndDay
    this.#settings = settings
    this.#hint = hint
    this.#ask = ask
    this.#search = search
    this.#support = support
    this.#notes = notes
    this.#helpDivider = helpDivider

    this.#renderer.mount(character, options.pack)
    this.setPrefs(options.prefs)
    this.setCapabilities(options.capabilities ?? { quiet: true, dnd: false, settingsHref: null })
    this.setItems(options.items ?? [])

    // One frame later, so the opacity transition has something to start from.
    requestAnimationFrame(() => root.setAttribute('data-ready', ''))
  }

  render(state: MascotState, modifiers: Modifiers): void {
    this.#state = state
    const names = (Object.keys(modifiers) as Array<keyof Modifiers>).filter((name) => modifiers[name]).sort()
    this.setAttribute('data-modifiers', names.join(' '))
    this.#paint()
    this.#renderer.setModifiers(modifiers)
  }

  /** What is drawn: the Director's state, or the pointing while a ring stands and nothing more urgent is going on. */
  #paint(): void {
    const shown: PlayState = this.#pointing && PRIORITY[this.#state] >= POINT_FROM_PRIORITY ? 'point-at' : this.#state
    this.setAttribute('data-state', shown)
    // A renderer is asked only for a state the pack draws: a stand-in is found here, once, for every renderer.
    const drawn = this.#pack === null ? shown : resolveState(shown, this.#pack.manifest)
    if (drawn !== null) this.#renderer.play(drawn)
  }

  /** The worst status behind the `concern` modifier, for the colour of the badge; null takes it away. */
  setConcern(level: 'warning' | 'error' | null): void {
    if (level === null) this.removeAttribute('data-concern')
    else this.setAttribute('data-concern', level)
  }

  setCorner(corner: Corner): void {
    this.#corner = corner
    this.setAttribute('data-corner', corner)
  }

  setSize(size: Size): void {
    this.setAttribute('data-size', size)
  }

  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(on: boolean): void {
    this.#draggable = on
    this.toggleAttribute('data-draggable', on)
    if (!on) this.#finishDrag(false)
  }

  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(capabilities: Capabilities): void {
    if (this.#quiet !== null) this.#quiet.hidden = !capabilities.quiet
    if (this.#dndHour !== null) this.#dndHour.hidden = !capabilities.dnd
    if (this.#dndDay !== null) this.#dndDay.hidden = !capabilities.dnd
    if (this.#settings !== null) {
      const href = capabilities.settingsHref
      this.#settings.hidden = href === null
      if (href === null) this.#settings.removeAttribute('href')
      else this.#settings.href = href
    }
    if (this.#hint !== null) this.#hint.hidden = capabilities.hint !== true
    if (this.#ask !== null) this.#ask.hidden = capabilities.ask !== true
    if (this.#search !== null) this.#search.hidden = capabilities.search !== true
    const label = capabilities.support ?? null
    if (this.#support !== null) {
      this.#support.hidden = label === null
      if (label !== null) this.#support.textContent = label
    }
    if (this.#notes !== null) this.#notes.hidden = capabilities.notes !== true
    if (this.#helpDivider !== null) {
      this.#helpDivider.hidden = capabilities.hint !== true && capabilities.ask !== true && capabilities.search !== true && label === null && capabilities.notes !== true
    }
  }

  /** Moves the character up by this many pixels, away from what stands over its place (toasts, the bar of unsaved changes). */
  setLift(px: number): void {
    this.style.setProperty('--mascot-lift', `${px}px`)
  }

  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox(): { left: number; right: number; top: number; bottom: number } | null {
    if (!(this.getAttribute('data-corner') ?? '').startsWith('bottom')) return null
    const rect = this.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return null
    // The rectangle is often caught in the middle of the step's transition (bottom 0.2s), so the place comes from the window, not from it.
    const gap = Number.parseFloat(getComputedStyle(this).getPropertyValue('--mascot-gap')) || 16
    const bottom = document.documentElement.clientHeight - gap
    return { left: rect.left, right: rect.right, top: bottom - rect.height, bottom }
  }

  /** The renderer is asked only for what it claimed (PCK-13): the three methods below and `setSeason` do nothing otherwise. */
  look(x: number, y: number): void {
    if (this.#renderer.capabilities.look === true) this.#renderer.look?.(x, y)
  }

  /** A short pose of the character; the pack skips one it does not draw. */
  move(name: MoveId): void {
    if (this.#renderer.capabilities.moves === true) this.#renderer.move?.(name)
  }

  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(a: number, b: number): void {
    if (this.#renderer.capabilities.moves === true) this.#renderer.setLifeOffsets?.(a, b)
  }

  /** The look of a season; null takes it away. Mirrored on the host as `data-season`, for the tests and the page's own CSS. */
  setSeason(id: SeasonId | null): void {
    if (this.#renderer.capabilities.seasons !== true) return
    if (id === null) this.removeAttribute('data-season')
    else this.setAttribute('data-season', id)
    this.#renderer.setSeason?.(id)
  }

  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(on: boolean): void {
    this.#counting = on
    if (!on) this.#clicks = []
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

  setPrefs(prefs: PrefsView): void {
    this.#pause?.setAttribute('aria-checked', String(prefs.paused))
    this.#quiet?.setAttribute('aria-checked', String(prefs.quiet))
    this.toggleAttribute('data-hidden', prefs.hidden)
    if (this.#trigger !== null) this.#trigger.hidden = prefs.hidden
    if (this.#restore !== null) this.#restore.hidden = !prefs.hidden
    if (prefs.hidden) {
      this.closeMenu()
      this.closeCard()
      this.#clearBubble()
    }
  }

  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(text: string, ttlMs = 4500, decorative = false): void {
    if (this.#bubble === null || this.#notice === null || this.#chatter === null || this.hasAttribute('data-hidden')) return
    // A person who is reading a card is not interrupted by a remark standing over it.
    if (this.#card !== null) return
    if (this.#bubbleTimer !== null) clearTimeout(this.#bubbleTimer)
    this.#notice.textContent = decorative ? '' : text
    this.#chatter.textContent = decorative ? text : ''
    this.#bubble.toggleAttribute('data-decorative', decorative)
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

  /**
   * Shows a card over the character's corner and takes the focus into it. Not a modal window: the page behind keeps
   * working, Esc closes the card and gives the focus back to the character's button.
   */
  showCard(spec: CardSpec): void {
    const root = this.#root
    if (root === null || this.hasAttribute('data-hidden')) return
    this.closeCard()
    this.closeMenu()
    this.#clearBubble()

    const card = document.createElement('div')
    card.className = 'card'
    card.tabIndex = -1
    card.setAttribute('role', 'dialog')
    card.setAttribute('aria-modal', 'false')
    card.setAttribute('aria-labelledby', 'mascot-card-title')
    card.setAttribute('data-testid', 'mascot-card')
    card.addEventListener(
      'keydown',
      this.#safe((event: KeyboardEvent) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        this.closeCard(true)
      }),
    )

    const title = document.createElement('div')
    title.id = 'mascot-card-title'
    title.className = 'card-title'
    title.setAttribute('data-testid', 'mascot-card-title')
    title.textContent = spec.title
    card.append(title)

    if (spec.text !== undefined && spec.text !== '') card.append(this.#cardText(spec.text, 'mascot-card-text'))
    if (spec.body !== undefined) {
      const body = document.createElement('div')
      body.className = 'card-body'
      body.setAttribute('data-testid', 'mascot-card-body')
      spec.body(body)
      card.append(body)
    }
    if (spec.own === true) card.setAttribute('data-own', '')

    const actions = document.createElement('div')
    actions.className = 'card-actions'
    let form: AskForm | null = null
    if (spec.ask !== undefined) {
      card.setAttribute('data-ask', '')
      form = buildAsk(spec.ask, {
        link: (href, label, testId, external) => this.#cardLink(href, label, testId, external, false),
        safe: (fn) => this.#safe(fn),
        // The card goes first: an action may open a card of its own, which this one must not take away.
        action: (id: AskAction) => {
          this.closeCard()
          this.onAction?.(id)
        },
      })
      card.append(...form.nodes)
      actions.append(form.send)
    }
    if (spec.link !== undefined) {
      actions.append(this.#cardLink(spec.link.href, spec.link.label, 'mascot-card-link', spec.link.external, false))
    }
    if (spec.consent !== undefined) {
      const consent = spec.consent
      card.append(this.#cardText(consent.text, 'mascot-support-text'))
      const details = document.createElement('ul')
      details.className = 'card-details'
      details.setAttribute('data-testid', 'mascot-support-details')
      for (const detail of consent.details) {
        const line = document.createElement('li')
        line.textContent = `${detail.label}: ${detail.value}`
        details.append(line)
      }
      card.append(details)
      actions.append(
        this.#cardLink(consent.attach.href, consent.attach.label, 'mascot-support-attach', consent.external, true),
        this.#cardLink(consent.plain.href, consent.plain.label, 'mascot-support-plain', consent.external, false),
      )
    }

    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'card-close'
    close.setAttribute('data-testid', 'mascot-card-close')
    close.textContent = spec.closeLabel
    close.addEventListener('click', this.#safe(() => this.closeCard(true)))
    actions.append(close)
    card.append(actions)

    root.append(card)
    this.#card = card
    this.#cardOwn = spec.own === true
    this.#askForm = form
    // The field takes the focus in a card of a question, so that the person can type at once.
    if (form === null) card.focus()
    else form.focus()
  }

  /** What the card of a question shows: the wait, the answer or the failure. Nothing when no such card is open. */
  showAsk(view: AskView): void {
    this.#askForm?.show(view)
  }

  /** Whether the open card is a person's own work place (the notes), which a new page does not take away. */
  ownCardOpen(): boolean {
    return this.#card !== null && this.#cardOwn
  }

  /** Whether the mascot is in the middle of something a reminder must not break: the menu, a card of the help, or no character at all. */
  busy(): boolean {
    return this.hidden || this.hasAttribute('data-hidden') || (this.#menu !== null && !this.#menu.hidden) || (this.#card !== null && !this.#cardOwn)
  }

  /** Puts the focus on the open card, or on the character's button when there is none; Escape works from both. */
  focusHome(): void {
    ;(this.#card ?? this.#trigger)?.focus()
  }

  /** The layer reminders are drawn in: a live region of its own, over the card, that takes no focus (ADR-010, item 15). */
  layer(): HTMLElement | null {
    if (this.#root === null) return null
    if (this.#layer === null) {
      const layer = document.createElement('div')
      layer.className = 'reminders'
      layer.setAttribute('role', 'status')
      layer.setAttribute('aria-live', 'polite')
      layer.setAttribute('data-testid', 'mascot-reminders')
      this.#root.append(layer)
      this.#layer = layer
    }
    return this.#layer
  }

  /** Adds a stylesheet to the shadow root; a later mount does not know it, so the caller passes it in `styles` as well. */
  addStyles(css: string): void {
    if (this.shadowRoot !== null) applyStyles(this.shadowRoot, [css])
  }

  /** Takes the card and its ring away; `restoreFocus` gives the focus back to the character's button. */
  closeCard(restoreFocus = false): void {
    const card = this.#card
    if (card === null) return
    this.#card = null
    this.#cardOwn = false
    this.#askForm = null
    card.remove()
    this.setRing(null)
    if (restoreFocus) this.#trigger?.focus()
    this.onCardClose?.()
  }

  /**
   * A ring around a place of the page, drawn in a layer of its own that takes no clicks, and the character points
   * while it stands. It belongs to the card: with no card there is no ring. The box is the element's, in the window's
   * coordinates; null takes the ring away.
   */
  setRing(box: Box | null): void {
    if (box === null || this.#card === null) {
      this.#ring?.remove()
      this.#ring = null
      this.#point(false)
      return
    }
    let ring = this.#ring
    if (ring === null) {
      ring = document.createElement('div')
      ring.className = 'point-ring'
      ring.setAttribute('aria-hidden', 'true')
      ring.setAttribute('data-testid', 'mascot-point-ring')
      this.shadowRoot?.append(ring)
      this.#ring = ring
    }
    // CSSOM, not a style attribute: a strict Content-Security-Policy allows it.
    ring.style.setProperty('left', `${box.left - RING_PAD_PX}px`)
    ring.style.setProperty('top', `${box.top - RING_PAD_PX}px`)
    ring.style.setProperty('width', `${box.width + RING_PAD_PX * 2}px`)
    ring.style.setProperty('height', `${box.height + RING_PAD_PX * 2}px`)
    this.#point(true)
  }

  #point(on: boolean): void {
    if (this.#pointing === on) return
    this.#pointing = on
    this.#paint()
  }

  #cardText(text: string, testId: string): HTMLElement {
    const paragraph = document.createElement('p')
    paragraph.className = 'card-text'
    paragraph.setAttribute('data-testid', testId)
    paragraph.textContent = text
    return paragraph
  }

  /** A link that looks like a button; the address was checked by whoever built the card. */
  #cardLink(href: string, label: string, testId: string, external: boolean, primary: boolean): HTMLAnchorElement {
    const link = document.createElement('a')
    link.className = 'card-link'
    link.href = href
    link.textContent = label
    link.setAttribute('data-testid', testId)
    if (primary) link.setAttribute('data-primary', '')
    if (external) {
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    // The card goes after the click is through: a link taken out of the page in its own handler may not be followed.
    // An address of the panel leaves the page, so the focus only comes back when the page stays.
    const stays = external || href.startsWith('mailto:')
    link.addEventListener('click', this.#safe(() => setTimeout(() => this.closeCard(stays), 0)))
    return link
  }

  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback(): void {
    this.#abandonPress()
  }

  destroy(): void {
    this.#abandonPress()
    this.closeMenu()
    this.closeCard()
    this.#clearBubble()
    this.#renderer.destroy()
    this.remove()
  }

  #safe<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
    return (...args) => {
      try {
        fn(...args)
      } catch (error) {
        if (this.onError === null) throw error
        this.onError(error)
      }
    }
  }

  #item(label: string, testId: string, role: string, action: MenuAction): HTMLButtonElement {
    const item = document.createElement('button')
    item.type = 'button'
    item.className = 'item'
    item.setAttribute('role', role)
    item.setAttribute('data-testid', testId)
    item.textContent = label
    item.addEventListener(
      'click',
      this.#safe(() => {
        this.onAction?.(action)
        if (CLOSING.has(action)) this.closeMenu()
      }),
    )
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
      item.addEventListener('click', this.#safe(() => this.closeMenu(spec.newTab)))
    } else if (item instanceof HTMLButtonElement) {
      item.type = 'button'
      item.addEventListener(
        'click',
        this.#safe(() => {
          this.closeMenu(true)
          this.onSelect?.(spec.id)
        }),
      )
    }
    return item
  }

  #items(): HTMLElement[] {
    return Array.from(this.#menu?.querySelectorAll<HTMLElement>('.item') ?? []).filter((item) => !item.hidden)
  }

  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #onClick(event: MouseEvent): void {
    if (this.#swallowClick) {
      this.#swallowClick = false
      event.preventDefault()
      return
    }
    if (this.#counting && event.detail > 0) {
      const now = Date.now()
      this.#clicks = [...this.#clicks.filter((at) => now - at <= POKE_WINDOW_MS), now]
      if (this.#clicks.length >= POKE_CLICKS) {
        this.#clicks = []
        this.closeMenu()
        this.onPoke?.()
        return
      }
    }
    this.#toggleMenu()
  }

  #onPress(event: PointerEvent): void {
    if (!this.#draggable || !event.isPrimary || event.button !== 0 || this.#press !== null) return
    this.#press = { pointer: event.pointerId, x: event.clientX, y: event.clientY, dragging: false, box: null, dx: 0, dy: 0 }
    document.addEventListener('dragstart', this.#refuseNativeDrag, true)
    try {
      // The pointer stays with the character while it is taken out of it, over the page or out of the window.
      this.#trigger?.setPointerCapture(event.pointerId)
    } catch {
      // The pointer is gone already: no drag starts, and a click stays a click.
    }
  }

  #onDrag(event: PointerEvent): void {
    const press = this.#press
    if (press === null || event.pointerId !== press.pointer) return
    const moveX = event.clientX - press.x
    const moveY = event.clientY - press.y
    if (!press.dragging) {
      if (Math.hypot(moveX, moveY) < DRAG_THRESHOLD_PX) return
      this.#beginDrag(press)
    }
    const box = press.box
    const root = this.#root
    if (box === null || root === null) return
    // The host stays in its corner and the character moves by a transform, so the place the host takes does not change under the lift logic.
    const page = document.documentElement
    press.dx = clamp(moveX, -box.left, page.clientWidth - box.right)
    press.dy = clamp(moveY, -box.top, page.clientHeight - box.bottom)
    root.style.transform = `translate(${press.dx}px, ${press.dy}px)`
  }

  #beginDrag(press: Press): void {
    press.dragging = true
    press.box = this.getBoundingClientRect()
    this.#endSettle()
    this.closeMenu()
    this.#clearBubble()
    this.setAttribute('data-dragging', '')
  }

  #onRelease(event: PointerEvent, drop: boolean): void {
    if (this.#press === null || event.pointerId !== this.#press.pointer) return
    this.#finishDrag(drop)
  }

  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #finishDrag(drop: boolean): void {
    const press = this.#press
    if (press === null) return
    this.#press = null
    document.removeEventListener('dragstart', this.#refuseNativeDrag, true)
    try {
      this.#trigger?.releasePointerCapture(press.pointer)
    } catch {
      // Released already, with the pointer.
    }
    const box = press.box
    if (!press.dragging || box === null) return

    this.removeAttribute('data-dragging')
    this.#swallowClick = true
    setTimeout(() => {
      this.#swallowClick = false
    }, 0)

    const left = box.left + press.dx
    const top = box.top + press.dy
    const corner = drop ? nearestCorner(left + box.width / 2, top + box.height / 2) : this.#corner
    if (corner !== this.#corner) {
      this.setCorner(corner)
      this.onMove?.(corner)
    }
    const now = this.getBoundingClientRect()
    this.#settle(left - now.left, top - now.top)
  }

  #abandonPress(): void {
    this.#press = null
    document.removeEventListener('dragstart', this.#refuseNativeDrag, true)
    this.#endSettle()
  }

  /** The character glides from where it was dropped to where its corner is. */
  #settle(dx: number, dy: number): void {
    const root = this.#root
    if (root === null) return
    this.#endSettle()
    const reduced = (this.getAttribute('data-modifiers') ?? '').split(' ').includes('reduced')
    if ((dx === 0 && dy === 0) || reduced) {
      root.style.transform = ''
      return
    }
    root.style.transform = `translate(${dx}px, ${dy}px)`
    // The old place has to be drawn once, without the transition, for the glide to start from it.
    root.getBoundingClientRect()
    root.setAttribute('data-settling', '')
    root.style.transform = ''
    this.#settleTimer = setTimeout(() => this.#endSettle(), SETTLE_MS + 50)
  }

  #endSettle(): void {
    if (this.#settleTimer !== null) clearTimeout(this.#settleTimer)
    this.#settleTimer = null
    this.#root?.removeAttribute('data-settling')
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

    this.#outside = this.#safe((event: PointerEvent) => {
      if (!event.composedPath().includes(this)) this.closeMenu()
    })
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
