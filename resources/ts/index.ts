/**
 * The mascot's entry point: a frontend plugin of laravel-admin.
 *
 * The panel's own bundle runs first and takes over `window.__ADMIN_PLUGINS__`;
 * this script, loaded after it, only pushes its description. Everything else
 * happens in install(): the overlay is created, the Director is fed with the
 * panel's events and the browser's signals, and what it decides is drawn.
 */
import { parseConfig, type MascotConfig } from './config'
import { FRONTEND_API, type BusEventName, type FrontendPlugin, type PluginContext } from './contract'
import { createDirector, reduce, type DirectorEffect, type DirectorInput, type DirectorState } from './Director'
import { defineMascotElement, type MascotElement, type MenuAction } from './MascotElement'
import { resolveItems, SELECT_EVENT, type MenuItemSpec } from './menuItems'
import { ballPack } from './pack'
import { Phrases, type PhraseId } from './phrases'
import { loadPrefs, loadWelcomeAt, savePrefs, saveWelcomeAt, type Prefs } from './storage'
import { liftAbove } from './toastLift'

const MIN_WIDTH = '(min-width: 768px)'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const ACTIVITY_EVERY_MS = 1000
const TOAST_STACK = '.uid-toast-list'
const TOAST_GAP = 8

/** The events the Director reads; anything else the panel sends is ignored here. */
const LISTENED: ReadonlySet<BusEventName> = new Set<BusEventName>([
  'page:enter',
  'request:start',
  'request:end',
  'toast',
  'confirm:open',
  'confirm:close',
  'reveal:open',
  'reveal:close',
  'search:open',
  'search:close',
  'search:results',
  'field:focus',
  'field:blur',
  'auth:change',
  'theme:change',
])

class Mascot {
  readonly #ctx: PluginContext
  #config: MascotConfig
  readonly #phrases: Phrases
  #prefs: Prefs = loadPrefs()
  #director: DirectorState
  #element: MascotElement | null = null
  #wake: ReturnType<typeof setTimeout> | null = null
  #lastActivity = 0
  #lookFrame = 0
  #lastLook: { x: number; y: number } | null = null
  #offBus: (() => void) | null = null
  #cleanup: Array<() => void> = []
  #toastList: Element | null = null
  #toastWatch: ResizeObserver | null = null

  constructor(ctx: PluginContext, config: MascotConfig) {
    this.#ctx = ctx
    this.#config = config
    this.#phrases = new Phrases(config.phrases, () => ctx.locale)
    this.#director = createDirector({
      now: Date.now(),
      authenticated: ctx.session.authenticated,
      lastWelcomeAt: loadWelcomeAt(),
      quiet: config.quiet || this.#prefs.quiet,
      browserOffline: typeof navigator !== 'undefined' && navigator.onLine === false,
      modifiers: {
        dark: ctx.theme === 'dark',
        disguise: ctx.session.impersonating || ctx.session.rolePreview,
        reduced: window.matchMedia(REDUCED_MOTION).matches,
        paused: this.#prefs.paused || document.hidden,
      },
    })
  }

  start(): () => void {
    this.#warnDropped()

    const wide = window.matchMedia(MIN_WIDTH)
    const onWidth = (): void => (wide.matches ? this.#show() : this.#hide())
    wide.addEventListener('change', onWidth)
    this.#cleanup.push(() => wide.removeEventListener('change', onWidth))
    onWidth()

    this.#offBus = this.#ctx.events.onAny((name, payload) => {
      if (LISTENED.has(name)) this.#feed({ type: 'event', name, payload })
    })
    // A page opened on the login form holds the guest's config; the panel reads it again after a sign-in.
    this.#cleanup.push(this.#ctx.events.on('config:change', () => this.#rereadMenu()))

    // The page the panel already shows when this script arrives.
    if (this.#ctx.page !== null) this.#feed({ type: 'event', name: 'page:enter', payload: { kind: this.#ctx.page } })

    this.#listen(window, 'online', () => this.#feed({ type: 'online', online: true }))
    this.#listen(window, 'offline', () => this.#feed({ type: 'online', online: false }))
    this.#listen(document, 'visibilitychange', () => this.#syncPaused())

    const motion = window.matchMedia(REDUCED_MOTION)
    const onMotion = (): void => this.#feed({ type: 'modifier', name: 'reduced', on: motion.matches })
    motion.addEventListener('change', onMotion)
    this.#cleanup.push(() => motion.removeEventListener('change', onMotion))

    // A sign of life resets the sleep timer and the gaze follows the pointer.
    // Only the pointer's position is read, never what is typed or clicked.
    const passive = { passive: true, capture: true } as const
    this.#listen(window, 'pointermove', (event) => {
      this.#activity()
      this.#followPointer(event as PointerEvent)
    }, passive)
    this.#listen(window, 'pointerdown', () => this.#activity(), passive)
    this.#listen(window, 'keydown', () => this.#activity(), passive)

    return () => this.stop()
  }

  stop(): void {
    this.#offBus?.()
    this.#offBus = null
    this.#toastWatch?.disconnect()
    this.#toastWatch = null
    this.#toastList = null
    if (this.#wake !== null) clearTimeout(this.#wake)
    cancelAnimationFrame(this.#lookFrame)
    for (const undo of this.#cleanup.splice(0)) undo()
    this.#hide()
  }

  #listen(
    target: Window | Document,
    type: string,
    handler: (event: Event) => void,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(type, handler, options)
    this.#cleanup.push(() => target.removeEventListener(type, handler, options))
  }

  #show(): void {
    if (this.#element !== null) return
    defineMascotElement()
    const element = document.createElement('admin-mascot') as MascotElement
    element.onAction = (action) => this.#onAction(action)
    element.onSelect = (id) => this.#onSelect(id)
    // Added hidden when the login page is not to show it, so nothing flashes.
    element.hidden = !this.#visibleOnThisPage()
    document.body.append(element)
    element.mount({
      pack: ballPack,
      corner: this.#config.corner,
      size: this.#config.size,
      prefs: this.#prefs,
      items: this.#menuItems(),
      labels: {
        open: this.#phrases.get('menu.open'),
        pause: this.#phrases.get('menu.pause'),
        quiet: this.#phrases.get('menu.quiet'),
        hide: this.#phrases.get('menu.hide'),
        show: this.#phrases.get('menu.show'),
      },
    })
    this.#element = element
    element.render(this.#director.state, this.#director.modifiers)
  }

  #hide(): void {
    this.#element?.destroy()
    this.#element = null
  }

  #visibleOnThisPage(): boolean {
    return this.#config.showOnLogin || (this.#ctx.page !== null && this.#ctx.page !== 'login')
  }

  #feed(input: DirectorInput): void {
    const before = this.#director
    const result = reduce(before, input, Date.now(), this.#config.director)
    this.#director = result.state

    // What the previous person was given must not outlive the sign-out, nor show to the next one before the new config arrives.
    if (input.type === 'event' && input.name === 'auth:change' && !result.state.authenticated) {
      this.#config = { ...this.#config, menu: { items: [], dropped: 0 } }
    }

    if (this.#element !== null) {
      if (input.type === 'event' && input.name === 'page:enter') {
        this.#element.hidden = !this.#visibleOnThisPage()
      }
      if (input.type === 'event' && input.name === 'auth:change') {
        this.#element.setItems(this.#menuItems())
      }
      if (result.state.state !== before.state || !sameModifiers(result.state, before)) {
        this.#element.render(result.state.state, result.state.modifiers)
      }
    }

    if (input.type === 'event' && input.name === 'toast') this.#watchToasts()

    for (const effect of result.effects) this.#perform(effect)

    if (this.#wake !== null) clearTimeout(this.#wake)
    this.#wake = null
    if (result.wakeAt !== null) {
      this.#wake = setTimeout(() => this.#feed({ type: 'tick' }), Math.max(0, result.wakeAt - Date.now()) + 5)
    }
  }

  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #watchToasts(): void {
    if (typeof ResizeObserver === 'undefined') return
    const list = document.querySelector(TOAST_STACK)
    if (list === null || list === this.#toastList) return
    this.#toastWatch?.disconnect()
    this.#toastList = list
    this.#toastWatch = new ResizeObserver(() => this.#stepAboveToasts(list))
    this.#toastWatch.observe(list)
    this.#stepAboveToasts(list)
  }

  #stepAboveToasts(list: Element): void {
    const element = this.#element
    const box = element?.naturalBox() ?? null
    if (element === null) return
    const rect = list.getBoundingClientRect()
    const stack = { left: rect.left, right: rect.right, top: rect.top, height: rect.height }
    element.setLift(box === null ? 0 : liftAbove(stack, box, TOAST_GAP))
  }

  #perform(effect: DirectorEffect): void {
    if (effect.type === 'persist') {
      saveWelcomeAt(effect.lastWelcomeAt)
      return
    }
    const id: PhraseId = effect.phrase
    const name = (this.#ctx.user?.name ?? '').trim().split(/\s+/)[0] ?? ''
    this.#element?.say(this.#phrases.get(id, { name }))
  }

  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #menuItems(): MenuItemSpec[] {
    return this.#director.authenticated ? resolveItems(this.#config.menu.items, this.#ctx.locale) : []
  }

  #rereadMenu(): void {
    const menu = parseConfig(this.#ctx.config).menu
    this.#config = { ...this.#config, menu }
    this.#warnDropped()
    this.#element?.setItems(this.#menuItems())
  }

  #warnDropped(): void {
    if (this.#config.menu.dropped > 0) {
      this.#ctx.warn(`${this.#config.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`)
    }
  }

  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #onSelect(id: string): void {
    window.dispatchEvent(new CustomEvent(SELECT_EVENT, { detail: { id } }))
  }

  #onAction(action: MenuAction): void {
    const next: Prefs = { ...this.#prefs }
    if (action === 'pause') next.paused = !next.paused
    if (action === 'quiet') next.quiet = !next.quiet
    if (action === 'hide') next.hidden = true
    if (action === 'show') next.hidden = false
    this.#prefs = next
    savePrefs(next)
    this.#element?.setPrefs(next)
    this.#feed({ type: 'quiet', on: this.#config.quiet || next.quiet })
    this.#syncPaused()
  }

  #syncPaused(): void {
    this.#feed({ type: 'modifier', name: 'paused', on: this.#prefs.paused || document.hidden })
  }

  #activity(): void {
    const now = Date.now()
    if (now - this.#lastActivity < ACTIVITY_EVERY_MS) return
    this.#lastActivity = now
    this.#feed({ type: 'activity' })
  }

  #followPointer(event: PointerEvent): void {
    this.#lastLook = { x: event.clientX, y: event.clientY }
    if (this.#lookFrame !== 0 || this.#director.modifiers.reduced) return
    this.#lookFrame = requestAnimationFrame(() => {
      this.#lookFrame = 0
      const target = this.#lastLook
      const center = this.#element?.center() ?? null
      if (target === null || center === null) return
      const dx = target.x - center.x
      const dy = target.y - center.y
      const distance = Math.hypot(dx, dy)
      if (distance < 1) return this.#element?.look(0, 0)
      // The farther the pointer, the fuller the glance, up to 160 px.
      const strength = Math.min(1, distance / 160)
      this.#element?.look((dx / distance) * strength, (dy / distance) * strength)
    })
  }
}

function sameModifiers(a: DirectorState, b: DirectorState): boolean {
  const keys = Object.keys(a.modifiers) as Array<keyof DirectorState['modifiers']>
  return keys.every((key) => a.modifiers[key] === b.modifiers[key])
}

const plugin: FrontendPlugin = {
  name: 'mascot',
  api: FRONTEND_API,
  install(ctx) {
    const mascot = new Mascot(ctx, parseConfig(ctx.config))
    return mascot.start()
  },
}

;(window.__ADMIN_PLUGINS__ ??= []).push(plugin)
