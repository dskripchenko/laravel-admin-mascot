/**
 * The mascot's runtime: the part that draws and decides. The loader (loader.ts)
 * fetches this module only when a person is to see the mascot, and calls
 * start() with the config it already read.
 *
 * The Director is fed with the panel's events and the browser's signals, and
 * what it decides is drawn. An error anywhere in here takes the mascot down
 * for the rest of the session and leaves the panel alone (BHV-04).
 */
import { sendQuestion, type AskResult } from './ask'
import type { AskView } from './askCard'
import { parseConfig, type Corner, type MascotConfig, type PackRef } from './config'
import type { BusEventName, PluginContext } from './contract'
import {
  concernLevel,
  createDirector,
  reduce,
  UNSAFE,
  type DirectorConfig,
  type DirectorEffect,
  type DirectorInput,
  type DirectorState,
  type Profile,
} from './Director'
import {
  fetchHint,
  isExternal,
  NO_HELP,
  pointBox,
  screenKey,
  supportDetails,
  supportLabel,
  supportLinks,
  type HintCard,
  type SupportContext,
  type SupportLabels,
} from './help'
import { lensLine } from './lens'
import { defineMascotElement, type Capabilities, type MascotElement, type MenuAction } from './MascotElement'
import { resolveItems, safeUrl, SELECT_EVENT, type MenuItemSpec } from './menuItems'
import { callNotes } from './notesCall'
import type { NotesHandle, NotesKit, NotesModule } from './notesKit'
import { ballPack, fetchPack, type LoadedPack } from './pack'
import { Phrases } from './phrases'
import { PrefsModel, type PrefsView, type ServerState } from './prefs'
import { PrefsApi } from './prefsApi'
import type { Renderer } from './Renderer'
import { loadRenderer, unsupportedField } from './rendererLoader'
import { seasonOn, type SeasonId, type SeasonNow } from './seasons'
import { loadPrefs, loadWelcomeAt, saveWelcomeAt } from './storage'
import { SvgRenderer } from './SvgRenderer'
import { liftAboveAll, type StackBox } from './toastLift'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const ACTIVITY_EVERY_MS = 1000
const TOAST_STACK = '.uid-toast-list'
/** The panel's bars of unsaved changes: a screen's and a form's (docs/en/testing.md of laravel-admin, "data-testid"). */
const SAVE_BARS = '[data-testid="screen-savebar"], [data-testid="form-savebar"]'
const CLEARANCE_GAP = 8
/** A burst of changes in the page is looked at once, this long after it ends. */
const BAR_LOOKUP_MS = 120
const HOUR_MS = 60 * 60 * 1000
/** The idle moves of every person start at their own point inside this many seconds. */
const LIFE_SPREAD_S = 60
/** The remark of the lens is long: it stays in the bubble longer than the short ones. */
const LENS_BUBBLE_MS = 7000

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
  'notifications:change',
  'status:change',
])

/** Where the runtime gets a pack, the modules of a renderer and of the notes and the date from; a test puts its own. */
export interface RuntimeOptions {
  random?: () => number
  loadPack?: (url: string) => Promise<LoadedPack>
  loadRenderer?: (module: string) => Promise<Renderer>
  loadNotes?: () => Promise<NotesModule>
  today?: () => Date
}

/** The module of the notes sits next to the runtime and takes its query along, as the runtime does next to the loader. */
function notesUrl(): string {
  const self = new URL(import.meta.url)
  return new URL(`mascot-notes.js${self.search}`, self).href
}

export interface RuntimeHost {
  /** The runtime failed and is down for the rest of the session. */
  crashed(): void
}

export interface RuntimeHandle {
  stop(): void
  /**
   * Takes a newer config of the same person (the panel read it again, or the screen saved it). `fresh` says the
   * config was just read from the server, so it is the last word on do-not-disturb.
   */
  apply(raw: unknown, fresh?: boolean): void
}

function serverOf(config: MascotConfig): ServerState {
  return { enabled: config.enabled, quiet: config.quiet, paused: config.paused, corner: config.corner, seen: config.seen }
}

function apiOf(config: MascotConfig, ctx: PluginContext): PrefsApi | null {
  return config.api === null ? null : new PrefsApi(config.api, () => ctx.locale)
}

/** The shortcut the panel answers to: Cmd+K on a Mac, Ctrl+K elsewhere. */
function searchKey(): string {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const platform = nav.userAgentData?.platform ?? nav.platform ?? ''
  return /mac|iphone|ipad/i.test(platform) ? '\u2318K' : 'Ctrl+K'
}

class Mascot {
  readonly #ctx: PluginContext
  readonly #host: RuntimeHost
  #config: MascotConfig
  #phrases: Phrases
  readonly #prefs: PrefsModel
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
  #bar: Element | null = null
  #barWatch: ResizeObserver | null = null
  #barTimer: ReturnType<typeof setTimeout> | null = null
  #clearFrame = 0
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #dndUntil = 0
  #dndTimer: ReturnType<typeof setTimeout> | null = null
  #stopped = false
  #crashed = false
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #pack: LoadedPack = ballPack
  /** What draws it: the built-in SVG renderer, or the one an adapter package gave (PCK-13). Never reused after the element is gone. */
  #renderer: Renderer = new SvgRenderer()
  /** Whether the first pack has come and the mascot has started. */
  #running = false
  /** The pack and the module asked for, as one key; `undefined` before the first look at the config. A failed one is not asked again. */
  #packKey: string | undefined = undefined
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #packChoice = 0
  readonly #loadPack: (url: string) => Promise<LoadedPack>
  readonly #loadRenderer: (module: string) => Promise<Renderer>
  readonly #loadNotes: () => Promise<NotesModule>
  readonly #date: () => Date
  /** The season of the person's own calendar day, or null. Read at the start, on a new page and when the tab comes back, never by a timer (PRF-04). */
  #today: SeasonNow | null = null
  /** The look the element was last told about, so that a renderer is spoken to when it changes and not on every page. */
  #lookShown: SeasonId | null = null
  readonly #random: () => number
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #announceQuiet = true
  /** Counts the asks for a hint, so that an answer that comes after the person went elsewhere is dropped. */
  #helpToken = 0
  /** Takes the listeners of the ring off; null while no ring stands. */
  #unring: (() => void) | null = null
  #ringFrame = 0
  /** The question to the model that is in flight; null when none is. The person's text is never kept here, only passed on. */
  #askController: AbortController | null = null
  /** The notes module once it has come (NTE-10); null while nobody has needed it. */
  #notes: NotesHandle | null = null
  /** The module has been asked for and has not come: whether the card is to open when it does. */
  #notesAsked: { open: boolean } | null = null
  /** The styles the module added to the shadow root, so that a character drawn again gets them too. */
  #notesCss: string[] = []
  /** Tells the module its card is gone; set while the card of the notes is the open one. */
  #notesClose: (() => void) | null = null

  constructor(ctx: PluginContext, config: MascotConfig, host: RuntimeHost, options: RuntimeOptions = {}) {
    const random = options.random ?? Math.random
    this.#ctx = ctx
    this.#host = host
    this.#config = config
    this.#random = random
    this.#loadPack = options.loadPack ?? ((url) => fetchPack(url))
    this.#loadRenderer = options.loadRenderer ?? ((module) => loadRenderer(module))
    this.#loadNotes = options.loadNotes ?? (() => import(/* @vite-ignore */ notesUrl()) as Promise<NotesModule>)
    this.#date = options.today ?? (() => new Date())
    this.#today = seasonOn(this.#date())
    this.#phrases = new Phrases(config.phrases, () => ctx.locale, random)
    this.#prefs = new PrefsModel({
      api: apiOf(config, ctx),
      server: serverOf(config),
      quietForced: config.quietForced,
      locked: config.locked,
      local: loadPrefs(),
      onChange: (view) => this.#guard(() => this.#onPrefs(view))(),
    })
    const view = this.#prefs.view()
    this.#director = createDirector({
      now: Date.now(),
      authenticated: ctx.session.authenticated,
      lastWelcomeAt: loadWelcomeAt(),
      quiet: view.quiet,
      browserOffline: typeof navigator !== 'undefined' && navigator.onLine === false,
      hintSeen: this.#prefs.isSeen('search'),
      hidden: document.hidden,
      modifiers: {
        dark: ctx.theme === 'dark',
        disguise: ctx.session.impersonating || ctx.session.rolePreview,
        reduced: window.matchMedia(REDUCED_MOTION).matches,
        paused: view.paused || document.hidden,
      },
    })
  }

  start(): void {
    this.#warnDropped()
    this.#choosePack()
  }

  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #run(): void {
    this.#show()
    // The first look at the state, so that the character's life is on from the start and not from the first event.
    this.#feed({ type: 'tick' })

    this.#offBus = this.#ctx.events.onAny(
      this.#guard((name: BusEventName, payload: unknown) => {
        if (LISTENED.has(name)) this.#feed({ type: 'event', name, payload })
      }),
    )

    // The page the panel already shows when the runtime arrives.
    if (this.#ctx.page !== null) this.#feed({ type: 'event', name: 'page:enter', payload: { kind: this.#ctx.page } })

    this.#listen(window, 'online', () => this.#feed({ type: 'online', online: true }))
    this.#listen(window, 'offline', () => this.#feed({ type: 'online', online: false }))
    this.#listen(document, 'visibilitychange', () => {
      this.#syncPaused()
      if (!document.hidden) this.#readCalendar()
    })

    const motion = window.matchMedia(REDUCED_MOTION)
    const onMotion = this.#guard(() => this.#feed({ type: 'modifier', name: 'reduced', on: motion.matches }))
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

    this.#watchBars()
    // A reminder waits for this person: the module comes now, so that it can set its timer (NTE-05).
    if (this.#config.notes?.pending === true) this.#useNotes(false)
  }

  stop(): void {
    if (this.#stopped) return
    this.#stopped = true
    this.#stopNotes()
    this.#offBus?.()
    this.#offBus = null
    this.#helpToken++
    this.#endRing()
    this.#endAsk()
    this.#toastWatch?.disconnect()
    this.#toastWatch = null
    this.#toastList = null
    this.#barWatch?.disconnect()
    this.#barWatch = null
    this.#bar = null
    if (this.#barTimer !== null) clearTimeout(this.#barTimer)
    this.#barTimer = null
    cancelAnimationFrame(this.#clearFrame)
    if (this.#dndTimer !== null) clearTimeout(this.#dndTimer)
    this.#dndTimer = null
    if (this.#wake !== null) clearTimeout(this.#wake)
    this.#wake = null
    cancelAnimationFrame(this.#lookFrame)
    for (const undo of this.#cleanup.splice(0)) undo()
    this.#hide()
  }

  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(raw: unknown, fresh = false): void {
    if (this.#stopped) return
    if (fresh) this.#dndUntil = 0
    const next = parseConfig(raw)
    this.#config = next
    if (next.notes === null) this.#stopNotes()
    else if (next.notes.pending && this.#running) this.#useNotes(false)
    this.#phrases.setBooks(next.phrases)
    this.#choosePack()
    this.#warnDropped()
    // Only a config the person has just saved on the screen can earn the last remark about quiet mode: one read again
    // for another reason (a sign-in, a newer config) brings the choice the person made earlier.
    this.#announceQuiet = fresh
    try {
      this.#prefs.reload({ api: apiOf(next, this.#ctx), server: serverOf(next), quietForced: next.quietForced, locked: next.locked }, fresh)
    } finally {
      this.#announceQuiet = true
    }

    const element = this.#element
    if (element !== null) {
      this.#place(element)
      element.setSize(next.size)
      element.setCapabilities(this.#capabilities())
      element.setItems(this.#menuItems())
      element.setPoke(this.#counts())
      element.hidden = !this.#visibleOnThisPage()
      this.#showSeason()
    }
    // The thresholds and the reactions that are off belong to the new config; the next input uses them.
    this.#feed({ type: 'tick' })
  }

  crash(error: unknown): void {
    if (this.#crashed) return
    this.#crashed = true
    try {
      this.stop()
    } catch {
      // The panel matters more than the mascot's cleanup.
    }
    const message = error instanceof Error ? error.message : String(error)
    this.#ctx.warn(`The mascot stopped after an error: ${message}`)
    this.#host.crashed()
  }

  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #guard<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
    return (...args) => {
      try {
        fn(...args)
      } catch (error) {
        this.crash(error)
      }
    }
  }

  #listen(
    target: Window | Document,
    type: string,
    handler: (event: Event) => void,
    options?: AddEventListenerOptions,
  ): void {
    const guarded = this.#guard(handler)
    target.addEventListener(type, guarded, options)
    this.#cleanup.push(() => target.removeEventListener(type, guarded, options))
  }

  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #choosePack(): void {
    const ref = this.#config.pack
    const key = ref.url === null ? '' : `${ref.url}|${ref.renderer?.id ?? ''}|${ref.renderer?.module ?? ''}`
    if (key === this.#packKey) return
    this.#packKey = key
    const choice = ++this.#packChoice

    if (ref.url === null) {
      this.#adopt(ballPack, new SvgRenderer())
      return
    }
    this.#fetchCharacter(ref.url, ref.renderer).then(
      this.#guard(({ pack, renderer }) => {
        if (choice === this.#packChoice) this.#adopt(pack, renderer)
      }),
      this.#guard((error: unknown) => {
        if (choice !== this.#packChoice) return
        this.#fallBack(`The pack ${ref.id} was not loaded, the built-in one is shown: ${error instanceof Error ? error.message : String(error)}`)
      }),
    )
  }

  /**
   * The pack and what draws it. The module of an adapter's renderer comes from the page's config and is fetched with
   * the pack, not after it; it is fetched only for a pack that needs it, and only from a path of this site (SAF-03).
   */
  async #fetchCharacter(url: string, adapter: PackRef['renderer']): Promise<{ pack: LoadedPack; renderer: Renderer }> {
    const module = adapter?.module ?? null
    const [pack, made] = await Promise.all([
      this.#loadPack(url),
      module === null ? Promise.resolve(null) : this.#loadRenderer(module),
    ])
    if (pack.manifest.renderer === 'svg') return { pack, renderer: new SvgRenderer() }
    if (adapter === null || adapter.id !== pack.manifest.renderer) {
      throw new Error(`the pack needs the renderer ${pack.manifest.renderer}, which the page did not name`)
    }
    if (made === null) throw new Error(`the module of the renderer ${adapter.id} is not a path of this site`)
    const missing = unsupportedField(pack, made)
    if (missing !== null) throw new Error(`the renderer ${adapter.id} does not support ${missing}`)
    return { pack, renderer: made }
  }

  /** The built-in character stands in for one that cannot be drawn; the console says why, once. */
  #fallBack(reason: string): void {
    this.#ctx.warn(reason)
    this.#adopt(ballPack, new SvgRenderer())
  }

  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #adopt(pack: LoadedPack, renderer: Renderer): void {
    if (this.#stopped) return
    this.#hide()
    this.#pack = pack
    this.#renderer = renderer
    this.#phrases.setPack(pack.manifest.phrases ?? {})
    if (!this.#running) {
      this.#running = true
      this.#run()
      return
    }
    this.#show()
    this.#stepClear()
  }

  #show(): void {
    if (this.#element !== null || this.#stopped) return
    defineMascotElement()
    const element = document.createElement('admin-mascot') as MascotElement
    element.onAction = this.#guard((action: MenuAction) => this.#onAction(action))
    element.onSelect = this.#guard((id: string) => this.#onSelect(id))
    element.onError = (error) => this.crash(error)
    element.onPoke = this.#guard(() => this.#feed({ type: 'poke' }))
    element.onCardClose = this.#guard(() => {
      this.#endRing()
      // The answer to a question that is no longer asked for has nowhere to go.
      this.#endAsk()
      const close = this.#notesClose
      this.#notesClose = null
      close?.()
    })
    element.onMove = this.#guard((corner: Corner) => this.#prefs.setCorner(corner))
    // Added hidden when the login page is not to show it, so nothing flashes.
    element.hidden = !this.#visibleOnThisPage()
    document.body.append(element)
    const options = {
      pack: this.#pack,
      renderer: this.#renderer,
      corner: this.#prefs.corner,
      size: this.#config.size,
      prefs: this.#elementPrefs(),
      capabilities: this.#capabilities(),
      items: this.#menuItems(),
      styles: this.#notesCss,
      labels: {
        open: this.#phrases.get('menu.open'),
        pause: this.#phrases.get('menu.pause'),
        quiet: this.#phrases.get('menu.quiet'),
        dndHour: this.#phrases.get('menu.dnd-hour'),
        dndDay: this.#phrases.get('menu.dnd-day'),
        settings: this.#phrases.get('menu.settings'),
        hide: this.#phrases.get('menu.hide'),
        show: this.#phrases.get('menu.show'),
        hint: this.#phrases.get('menu.hint'),
        ask: this.#phrases.get('menu.ask'),
        search: this.#phrases.get('menu.search'),
        support: this.#phrases.get('menu.support'),
        notes: this.#phrases.get('menu.notes'),
      },
    }
    try {
      element.mount(options)
    } catch (error) {
      // The renderer of an adapter could not draw its pack: the built-in character is drawn instead, and the panel is not taken down.
      if (this.#pack.manifest.renderer === 'svg') throw error
      try {
        element.destroy()
      } catch {
        // A renderer that failed to mount may fail to leave as well; the element is gone from the page in any case.
        element.remove()
      }
      this.#ctx.warn(`The renderer of the pack ${this.#pack.manifest.id} failed, the built-in one is shown: ${error instanceof Error ? error.message : String(error)}`)
      this.#pack = ballPack
      this.#renderer = new SvgRenderer()
      this.#phrases.setPack(ballPack.manifest.phrases ?? {})
      this.#show()
      return
    }
    this.#element = element
    this.#lookShown = null
    element.setLifeOffsets(this.#random() * LIFE_SPREAD_S, this.#random() * LIFE_SPREAD_S)
    element.setPoke(this.#counts())
    element.setDraggable(this.#prefs.canMove)
    element.render(this.#director.state, this.#director.modifiers)
    element.setConcern(shownConcern(this.#director))
    this.#showSeason()
  }

  /** Reads the calendar again and shows what it says. */
  #readCalendar(): void {
    this.#today = seasonOn(this.#date())
    this.#showSeason()
  }

  #showSeason(): void {
    const look = this.#look()
    if (this.#element === null || look === this.#lookShown) return
    this.#lookShown = look
    this.#element.setSeason(look)
  }

  /**
   * R-19: the look of the season of today. The profile is the one the person chose, not the one the language lowers it
   * to: a look has no words, and it shows in every language. A tool is not asked for what it did not claim, and a pack
   * is not asked for a season it does not draw.
   */
  #look(): SeasonId | null {
    const today = this.#today
    if (today === null || this.#config.director.profile !== 'lively' || this.#config.director.disabled.includes('seasons')) return null
    if (this.#renderer.capabilities.seasons !== true || !(this.#pack.manifest.seasons ?? []).includes(today.id)) return null
    return today.id
  }

  /** The season the festive remarks may be about (R-28): the one shown, in a language that has the remarks written. */
  #festive(): SeasonNow | null {
    const today = this.#today
    return today !== null && this.#look() === today.id && this.#phrases.native(`season.${today.id}.poke`) ? today : null
  }

  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #place(element: MascotElement): void {
    element.setCorner(this.#prefs.corner)
    element.setDraggable(this.#prefs.canMove)
    // The corner decides what can stand over the character's place: the toasts and the bar of unsaved changes stand at the bottom.
    this.#stepClear()
  }

  #hide(): void {
    this.#element?.destroy()
    this.#element = null
  }

  #visibleOnThisPage(): boolean {
    return this.#config.showOnLogin || (this.#ctx.page !== null && this.#ctx.page !== 'login')
  }

  #feed(input: DirectorInput): void {
    if (this.#stopped) return
    // A new page is a moment to look at the date again: the greeting of the day of a holiday needs today's.
    if (input.type === 'event' && input.name === 'page:enter') this.#today = seasonOn(this.#date())
    const before = this.#director
    const result = reduce(before, input, Date.now(), this.#directorConfig())
    this.#director = result.state

    // What the previous person was given must not outlive the sign-out, nor show to the next one before the new config arrives.
    if (input.type === 'event' && input.name === 'auth:change' && !result.state.authenticated) {
      this.#config = { ...this.#config, menu: { items: [], dropped: 0 }, help: NO_HELP, api: null, screen: null, notes: null }
      this.#stopNotes()
    }

    if (this.#element !== null) {
      if (input.type === 'event' && input.name === 'page:enter') {
        this.#element.hidden = !this.#visibleOnThisPage()
        // A card belongs to the screen it was asked on; the next screen has its own hint, or none. The notes are the person's own.
        this.#closeHelp(true)
        this.#element.setCapabilities(this.#capabilities())
        this.#showSeason()
      }
      if (input.type === 'event' && input.name === 'auth:change') {
        // What the previous person was shown does not outlive the sign-out.
        this.#closeHelp()
        this.#element.setItems(this.#menuItems())
        this.#element.setCapabilities(this.#capabilities())
      }
      if (result.state.state !== before.state || !sameModifiers(result.state, before)) {
        this.#element.render(result.state.state, result.state.modifiers)
      }
      const concern = shownConcern(result.state)
      if (concern !== shownConcern(before)) this.#element.setConcern(concern)
    }

    if (input.type === 'event' && input.name === 'toast') this.#watchToasts()

    for (const effect of result.effects) this.#perform(effect)

    if (this.#wake !== null) clearTimeout(this.#wake)
    this.#wake = null
    if (result.wakeAt !== null) {
      this.#wake = setTimeout(
        this.#guard(() => this.#feed({ type: 'tick' })),
        Math.max(0, result.wakeAt - Date.now()) + 5,
      )
    }
  }

  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #watchToasts(): void {
    if (typeof ResizeObserver === 'undefined') return
    const list = document.querySelector(TOAST_STACK)
    if (list === null || list === this.#toastList) return
    this.#toastWatch?.disconnect()
    this.#toastList = list
    this.#toastWatch = new ResizeObserver(this.#guard(() => this.#stepClear()))
    this.#toastWatch.observe(list)
    this.#stepClear()
  }

  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #watchBars(): void {
    if (typeof MutationObserver === 'undefined') return
    const lookUp = this.#guard(() => {
      this.#barTimer = null
      const bar = document.querySelector(SAVE_BARS)
      if (bar !== this.#bar) {
        this.#barWatch?.disconnect()
        this.#barWatch = null
        this.#bar = bar
        if (bar !== null && typeof ResizeObserver !== 'undefined') {
          this.#barWatch = new ResizeObserver(this.#guard(() => this.#stepClear()))
          this.#barWatch.observe(bar)
        }
      }
      this.#stepClear()
    })
    const schedule = (): void => {
      if (this.#barTimer === null) this.#barTimer = setTimeout(lookUp, BAR_LOOKUP_MS)
    }
    const changes = new MutationObserver(this.#guard(schedule))
    changes.observe(document.body, { childList: true, subtree: true })
    this.#cleanup.push(() => changes.disconnect())

    // The bar sticks to the bottom only while the page is longer than the window: scrolling and resizing move it.
    const follow = (): void => {
      if (this.#bar === null || this.#clearFrame !== 0) return
      this.#clearFrame = requestAnimationFrame(this.#guard(() => {
        this.#clearFrame = 0
        this.#stepClear()
      }))
    }
    this.#listen(window, 'scroll', follow, { passive: true, capture: true })
    this.#listen(window, 'resize', follow, { passive: true })
    schedule()
  }

  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #stepClear(): void {
    const element = this.#element
    if (element === null) return
    const box = element.naturalBox()
    const stacks: StackBox[] = []
    for (const node of [this.#toastList, this.#bar]) {
      if (node === null || !node.isConnected) continue
      const rect = node.getBoundingClientRect()
      stacks.push({ left: rect.left, right: rect.right, top: rect.top, height: rect.height })
    }
    element.setLift(box === null ? 0 : liftAboveAll(stacks, box, CLEARANCE_GAP))
  }

  #perform(effect: DirectorEffect): void {
    if (effect.type === 'persist') {
      saveWelcomeAt(effect.lastWelcomeAt)
      return
    }
    if (effect.type === 'seen') {
      this.#prefs.markSeen(effect.hint)
      return
    }
    if (effect.type === 'move') {
      this.#element?.move(effect.move)
      return
    }
    if (effect.type === 'lens') {
      // An aside of the character, not news: a screen reader does not read it (ACC-03).
      this.#element?.say(lensLine(this.#phrases, this.#ctx.locale, effect.ms, effect.timing), LENS_BUBBLE_MS, true)
      return
    }
    const name = (this.#ctx.user?.name ?? '').trim().split(/\s+/)[0] ?? ''
    const text = this.#phrases.get(effect.phrase, { name, key: searchKey() }, this.#profile() !== 'plain')
    // The remarks of the character are decoration: a screen reader does not read them (ACC-03).
    this.#element?.say(text, undefined, effect.phrase.startsWith('grumble.') || effect.phrase.startsWith('season.'))
  }

  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #profile(): Profile {
    const profile = this.#config.director.profile
    return profile === 'lively' && !this.#phrases.native('grumble.wait') ? 'calm' : profile
  }

  #directorConfig(): DirectorConfig {
    return { ...this.#config.director, profile: this.#profile(), season: this.#festive() }
  }

  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #counts(): boolean {
    return this.#profile() === 'lively' && !this.#config.director.disabled.includes('poke')
  }

  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #menuItems(): MenuItemSpec[] {
    return this.#director.authenticated ? resolveItems(this.#config.menu.items, this.#ctx.locale) : []
  }

  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #capabilities(): Capabilities {
    const personal = this.#director.authenticated && this.#prefs.remote
    const screen = this.#config.screen
    const href = personal && screen !== null ? safeUrl(`${this.#ctx.base}/screens/${screen}`, location.href) : null
    const help = this.#config.help
    const signedIn = this.#director.authenticated
    return {
      quiet: this.#prefs.canQuiet,
      dnd: personal,
      settingsHref: href,
      hint: this.#hasHint(),
      ask: signedIn && help.ask && help.api !== null,
      // The core before 1.86 has no `ctx.search`: there is nothing to open, so the item is not offered.
      search: signedIn && help.search && this.#ctx.search !== undefined,
      support: signedIn && help.support !== null ? supportLabel(help.support, this.#ctx.locale, this.#phrases.get('menu.support')) : null,
      notes: signedIn && this.#config.notes !== null,
    }
  }

  /** The key of the screen the person is on, from the address of the page. */
  #screenKey(): string | null {
    return screenKey(location.pathname, this.#ctx.base)
  }

  #hasHint(): boolean {
    const key = this.#screenKey()
    return this.#director.authenticated && this.#config.help.api !== null && key !== null && this.#config.help.keys.includes(key)
  }

  /** The text of a hint is asked for only now, by the person's choice: the wiki changes between loads and the server checks the access each time. */
  #showHint(): void {
    const api = this.#config.help.api
    const key = this.#screenKey()
    if (api === null || key === null || !this.#hasHint()) return
    const token = ++this.#helpToken
    void fetchHint(api, key, this.#ctx.locale).then(
      this.#guard((card: HintCard | null) => {
        if (token === this.#helpToken && !this.#stopped) this.#openHint(card)
      }),
    )
  }

  /** A hint that cannot be had (gone, closed, the network) is told as no hint: the card never says which. */
  #openHint(card: HintCard | null): void {
    const element = this.#element
    if (element === null) return
    const href = card?.url ?? null
    element.showCard({
      title: card?.title ?? this.#phrases.get('menu.hint'),
      text: card?.text ?? this.#phrases.get('help.none'),
      ...(href === null ? {} : { link: { href, label: this.#phrases.get('help.more'), external: isExternal(href) } }),
      closeLabel: this.#phrases.get('help.close'),
    })
    const point = card?.point ?? null
    if (point !== null) this.#startRing(point)
  }

  /** The ring follows the element while the card is open: it goes when the element is out of sight and comes back with it. */
  #startRing(testId: string): void {
    this.#endRing()
    const box = pointBox(testId)
    if (box === null) return
    this.#element?.setRing(box)

    const follow = this.#guard(() => {
      if (this.#ringFrame !== 0) return
      this.#ringFrame = requestAnimationFrame(
        this.#guard(() => {
          this.#ringFrame = 0
          this.#element?.setRing(pointBox(testId))
        }),
      )
    })
    const options = { passive: true, capture: true } as const
    window.addEventListener('scroll', follow, options)
    window.addEventListener('resize', follow, options)
    this.#unring = () => {
      window.removeEventListener('scroll', follow, options)
      window.removeEventListener('resize', follow, options)
      cancelAnimationFrame(this.#ringFrame)
      this.#ringFrame = 0
    }
  }

  #endRing(): void {
    this.#unring?.()
    this.#unring = null
  }

  #closeHelp(keepNotes = false): void {
    this.#helpToken++
    if (!keepNotes || this.#element?.ownCardOpen() !== true) this.#element?.closeCard()
  }

  /** The module of the notes is fetched when it is first needed: the item is chosen, or a reminder waits (NTE-10). */
  #useNotes(open: boolean): void {
    if (this.#stopped || this.#config.notes === null || !this.#director.authenticated) return
    if (this.#notes !== null) {
      if (open) this.#notes.open()
      return
    }
    if (this.#notesAsked !== null) {
      this.#notesAsked.open ||= open
      return
    }
    const asked = { open }
    this.#notesAsked = asked
    this.#loadNotes().then(
      this.#guard((module) => {
        this.#notesAsked = null
        // The person may have left, or the notes may have been switched off, while the file was on its way.
        if (this.#stopped || this.#config.notes === null || !this.#director.authenticated) return
        if (typeof module.start !== 'function') throw new Error('the module of the notes has no start function')
        this.#notes = module.start(this.#notesKit())
        if (asked.open) this.#notes.open()
      }),
      this.#guard(() => {
        // No file (the package was updated and `admin:publish` was not run): the rest of the mascot works on.
        this.#notesAsked = null
        if (asked.open) this.#element?.say(this.#phrases.get('menu.notes-unavailable'))
      }),
    )
  }

  #stopNotes(): void {
    const notes = this.#notes
    this.#notes = null
    this.#notesAsked = null
    notes?.stop()
  }

  /** What the module may use of the runtime. It gets no event, no state and no value of the panel (SAF-13). */
  #notesKit(): NotesKit {
    return {
      labels: {
        title: this.#phrases.get('menu.notes'),
        close: this.#phrases.get('help.close'),
        unavailable: this.#phrases.get('menu.notes-unavailable'),
      },
      locale: () => this.#ctx.locale,
      call: (method, action, body) => callNotes(this.#config.notes?.api ?? '', this.#ctx.locale, method, action, body),
      safe: (fn) => this.#guard(fn),
      styles: (css) => {
        this.#notesCss.push(css)
        this.#element?.addStyles(css)
      },
      card: (spec) => {
        const places: HTMLElement[] = []
        this.#element?.showCard({ title: spec.title, closeLabel: spec.closeLabel, own: true, body: (node) => places.push(node) })
        const place = places[0] ?? null
        if (place !== null) this.#notesClose = spec.onClose
        return place
      },
      closeCard: () => {
        if (this.#notesClose !== null) this.#element?.closeCard()
      },
      layer: () => this.#element?.layer() ?? null,
      refocus: () => this.#element?.focusHome(),
      canNotify: () => {
        const director = this.#director
        // A moment that is safe for the character (CHR-06), and nothing that a reminder would break.
        return director.authenticated && this.#element?.busy() === false && !UNSAFE.has(director.state) && Date.now() >= director.silentUntil
      },
    }
  }

  #supportLabels(): SupportLabels {
    return {
      screen: this.#phrases.get('help.screen'),
      language: this.#phrases.get('help.language'),
      version: this.#phrases.get('help.version'),
      subject: this.#phrases.get('help.subject'),
    }
  }

  /** The window of the consent: it lists what can go along before the person chooses, and nothing goes to a server of the package. */
  #showSupport(): void {
    const support = this.#config.help.support
    if (support === null || !this.#director.authenticated) return
    const labels = this.#supportLabels()
    const context: SupportContext = { screen: this.#screenKey(), locale: this.#ctx.locale, version: this.#config.help.version }
    const links = supportLinks(support, context, labels)
    if (links === null) return
    this.#element?.showCard({
      title: this.#phrases.get('help.support-title'),
      consent: {
        text: this.#phrases.get('help.support-text'),
        details: supportDetails(context, labels),
        attach: { href: links.attach, label: this.#phrases.get('help.attach') },
        plain: { href: links.plain, label: this.#phrases.get('help.plain') },
        external: links.external,
      },
      closeLabel: this.#phrases.get('help.close'),
    })
  }

  /** The card of a question: a field to type in. Nothing is asked until the person sends it. */
  #showAsk(): void {
    const help = this.#config.help
    if (!this.#director.authenticated || !help.ask || help.api === null) return
    this.#element?.showCard({
      title: this.#phrases.get('ask.title'),
      ask: {
        label: this.#phrases.get('ask.label'),
        placeholder: this.#phrases.get('ask.placeholder'),
        send: this.#phrases.get('ask.send'),
        privacy: this.#phrases.get('ask.privacy'),
        onSend: (question) => this.#sendQuestion(question),
      },
      closeLabel: this.#phrases.get('help.close'),
    })
  }

  /**
   * One question at a time. The Director is told that the mascot is waiting, so that the character thinks with the
   * person and the lens keeps quiet about the mascot's own request. The text is passed to the call and kept nowhere.
   */
  #sendQuestion(question: string): void {
    const api = this.#config.help.api
    if (api === null || this.#askController !== null || !this.#director.authenticated || !this.#config.help.ask) return
    const controller = new AbortController()
    this.#askController = controller
    this.#feed({ type: 'asking', on: true })
    this.#element?.showAsk({ kind: 'busy', text: this.#phrases.get('ask.sending') })
    void sendQuestion(api, question, this.#screenKey(), this.#ctx.locale, controller.signal).then(
      this.#guard((result: AskResult) => {
        // A card that was closed, or a page that was left, has taken the question back already.
        if (this.#askController !== controller) return
        this.#askController = null
        this.#feed({ type: 'asking', on: false })
        this.#element?.showAsk(this.#askView(result))
      }),
    )
  }

  #askView(result: AskResult): AskView {
    if (result.kind === 'answer') {
      return {
        kind: 'answer',
        text: result.answer,
        note: this.#phrases.get('ask.note'),
        sourcesLabel: this.#phrases.get('ask.sources'),
        sources: result.sources,
      }
    }
    const capabilities = this.#capabilities()
    const actions: Array<{ id: 'search' | 'support'; label: string }> = []
    // A way on for a person with no answer, only the ones the menu offers too; a limit is told as it is.
    if (result.kind !== 'limit') {
      if (capabilities.search === true) actions.push({ id: 'search', label: this.#phrases.get('menu.search') })
      if (capabilities.support != null) actions.push({ id: 'support', label: capabilities.support })
    }
    const text = result.kind === 'none' ? 'ask.none' : result.kind === 'limit' ? 'ask.limit' : 'ask.unavailable'
    return { kind: 'failure', text: this.#phrases.get(text), actions }
  }

  /** Takes the question back: nothing waits for its answer any more. */
  #endAsk(): void {
    const controller = this.#askController
    if (controller === null) return
    this.#askController = null
    controller.abort()
    this.#feed({ type: 'asking', on: false })
  }

  /** The panel's own search opens; what is typed there is not known to the mascot (ADR-004). */
  #openSearch(): void {
    if (this.#director.authenticated && this.#config.help.search) this.#ctx.search?.open()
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
    if (action === 'pause') this.#prefs.toggle('paused')
    else if (action === 'quiet') this.#prefs.toggle('quiet')
    else if (action === 'hide') this.#prefs.setHidden(true)
    else if (action === 'show') this.#comeBack()
    else if (action === 'hint') this.#showHint()
    else if (action === 'ask') this.#showAsk()
    else if (action === 'search') this.#openSearch()
    else if (action === 'support') this.#showSupport()
    else if (action === 'notes') this.#useNotes(true)
    else this.#suspend(action === 'dnd-hour' ? Date.now() + HOUR_MS : endOfToday())
  }

  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #comeBack(): void {
    if (this.#dndUntil > 0) {
      this.#dndUntil = 0
      void this.#prefs.suspendUntil(null)
      this.#watchSuspension()
    }
    if (this.#prefs.view().hidden) this.#prefs.setHidden(false)
  }

  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #suspend(until: number): void {
    void this.#prefs.suspendUntil(until)
    this.#dndUntil = until
    this.#watchSuspension()
  }

  #watchSuspension(): void {
    if (this.#dndTimer !== null) clearTimeout(this.#dndTimer)
    this.#dndTimer = null
    const wait = this.#dndUntil - Date.now()
    if (wait > 0) {
      this.#dndTimer = setTimeout(
        this.#guard(() => {
          this.#dndUntil = 0
          this.#watchSuspension()
        }),
        wait,
      )
    } else {
      this.#dndUntil = 0
    }
    this.#element?.setPrefs(this.#elementPrefs())
  }

  #elementPrefs(view: PrefsView = this.#prefs.view()): PrefsView {
    return this.#dndUntil > 0 ? { ...view, hidden: true } : view
  }

  #onPrefs(view: PrefsView): void {
    if (this.#stopped) return
    this.#element?.setPrefs(this.#elementPrefs(view))
    this.#element?.setCapabilities(this.#capabilities())
    if (this.#element !== null) this.#place(this.#element)
    // A change the person made on this page earns a last remark; the administrator's silence and a locked panel do not.
    this.#feed({ type: 'quiet', on: view.quiet, announce: this.#announceQuiet && this.#prefs.canQuiet })
    this.#syncPaused()
  }

  #syncPaused(): void {
    this.#feed({ type: 'hidden', on: document.hidden })
    this.#feed({ type: 'modifier', name: 'paused', on: this.#prefs.view().paused || document.hidden })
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
    this.#lookFrame = requestAnimationFrame(
      this.#guard(() => {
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
      }),
    )
  }
}

/** The next local midnight. */
function endOfToday(): number {
  const end = new Date()
  end.setHours(24, 0, 0, 0)
  return end.getTime()
}

/** The status the badge shows: the worst one while the `concern` modifier is on. */
function shownConcern(state: DirectorState): 'warning' | 'error' | null {
  return state.modifiers.concern ? concernLevel(state) : null
}

function sameModifiers(a: DirectorState, b: DirectorState): boolean {
  const keys = Object.keys(a.modifiers) as Array<keyof DirectorState['modifiers']>
  return keys.every((key) => a.modifiers[key] === b.modifiers[key])
}

export function start(ctx: PluginContext, raw: unknown, host: RuntimeHost, options: RuntimeOptions = {}): RuntimeHandle {
  const mascot = new Mascot(ctx, parseConfig(raw), host, options)
  try {
    mascot.start()
  } catch (error) {
    mascot.crash(error)
  }
  return { stop: () => mascot.stop(), apply: (next, fresh) => mascot.apply(next, fresh) }
}
