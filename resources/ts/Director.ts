/**
 * The Director decides what the mascot does. It is a pure function: the state
 * and an input go in, the next state and a list of effects come out, and time
 * is passed from outside, so a test runs a whole afternoon in a millisecond.
 *
 * It sees event types and technical numbers only (ADR-004). Nothing here reads
 * what a person typed, searched for or was shown.
 */
import type { BusEventName, BusEvents, RequestTiming } from './contract'
import { readTiming } from './lens'
import type { HintId, ReactionId } from './reactions'
import type { SeasonId, SeasonNow } from './seasons'

export type MascotState =
  | 'idle'
  | 'sleep'
  | 'welcome'
  | 'thinking'
  | 'long-wait'
  | 'search'
  | 'shrug'
  | 'success'
  | 'error'
  | 'danger'
  | 'privacy'
  | 'blocked'
  | 'lost'
  | 'offline'

/** What the character can be drawn in: the Director's states and the pointing the runtime itself asks for (R-18). */
export type PlayState = MascotState | 'point-at'

/** A state that lasts a set time and then goes away by itself. */
export type Moment = 'success' | 'error' | 'welcome' | 'shrug' | 'blocked' | 'lost'

/** From the quietest to the liveliest (src/Personality.php keeps the same list). */
export const PROFILES = ['plain', 'calm', 'lively'] as const

export type Profile = (typeof PROFILES)[number]

/** A short pose the runtime asks the pack for; the pack says which ones it can draw. */
export type MoveId = 'yawn' | 'stretch' | 'squint' | 'huff' | 'nod'

export type PhraseKey =
  | 'welcome'
  | 'long-wait'
  | 'error'
  | 'danger'
  | 'hint.search'
  | 'notification'
  | 'concern'
  | 'grumble.wait'
  | 'grumble.wait-long'
  | 'grumble.relief'
  | 'grumble.wake'
  | 'grumble.poke.1'
  | 'grumble.poke.2'
  | 'grumble.poke.3'
  | 'grumble.quiet'
  | `season.${SeasonId}.greeting`
  | `season.${SeasonId}.poke`

export interface Modifiers {
  disguise: boolean
  dark: boolean
  reduced: boolean
  paused: boolean
  /** The pack may let the character live in its idle time: set by the Director while the profile and the moment allow it. */
  life: boolean
  /** An indicator of the top bar is in `warning` or `error` (R-21). The Director's own decision, like `life`. */
  concern: boolean
}

/** The modifiers an input can switch; `life` is the Director's own decision. */
type InputModifier = 'disguise' | 'dark' | 'reduced' | 'paused'

/** The states in which the character is not in the mood for moves and remarks (docs/internal/personality.md, section 5). */
export const UNSAFE: ReadonlySet<MascotState> = new Set<MascotState>(['privacy', 'danger', 'offline', 'error', 'blocked', 'lost'])

/** The lower the number, the higher the priority (docs/internal/behaviors.md, section 2). */
export const PRIORITY: Record<MascotState, number> = {
  privacy: 1,
  danger: 2,
  offline: 3,
  error: 4,
  'long-wait': 5,
  thinking: 6,
  search: 7,
  shrug: 7,
  success: 8,
  blocked: 8,
  lost: 8,
  welcome: 8,
  idle: 9,
  sleep: 9,
}

/** The limits of the character; the numbers are the assumptions of docs/internal/behaviors.md, section 4. */
export interface CharacterConfig {
  /** How long before the sleep the yawn starts. */
  yawnLeadMs: number
  /** How long after an unsafe state the character still keeps still and quiet. */
  silenceAfterMs: number
  /** How long a request has run when the mascot grumbles, the first time and the second. */
  waitStepsMs: readonly [number, number]
  /** After a wait that had remarks, how long until the next wait may have some. */
  waitCooldownMs: number
  /** A sleep this long earns a remark on waking. */
  wakeAfterMs: number
  /** The least time between two remarks on waking. */
  wakeEveryMs: number
  /** How long after a series of clicks the next one counts as the next step. */
  pokeStepMs: number
  /** The silence after the third series of clicks. */
  pokeQuietMs: number
  /** The least time between two remarks about the quiet mode. */
  quietEveryMs: number
  /** The most remarks in one page load. */
  maxLines: number
}

export interface DirectorConfig {
  /** The profile in force: the one the person gets, already lowered by the ceiling and by the language. */
  profile: Profile
  character: CharacterConfig
  thinkingMs: number
  longWaitMs: number
  sleepMs: number
  momentMs: Record<Moment, number>
  cooldownMs: { success: number; error: number; speak: number }
  welcomeEveryMs: number
  /** How long after the first page the search hint waits, so it does not speak over the welcome. */
  hintDelayMs: number
  /** The reactions switched off, by the administrator or by the person. */
  disabled: readonly ReactionId[]
  /** Whether the lines about the companion signals are said at all (R-20, R-21); off unless the administrator turns them on (CTL-05). */
  signalPhrases: boolean
  /** The least time between two lines about the top bar. */
  concernEveryMs: number
  /** Whether the person hears the remarks about slow requests: the server's word (setting, right and the person's own choice, ADR-008). */
  lens: boolean
  /** A request that kept the person this long, at least, earns a remark (O-27: fixed, no setting). */
  lensMs: number
  /** The least time between two remarks of the lens. */
  lensEveryMs: number
  /**
   * The season the festive remarks may be about (R-28), or null: the runtime has already weighed the pack, the renderer
   * and the language, so that a remark is never said for a look that is not drawn or in a language it is not written in.
   */
  season: SeasonNow | null
}

export const DEFAULT_CHARACTER: CharacterConfig = {
  yawnLeadMs: 1500,
  silenceAfterMs: 10_000,
  waitStepsMs: [30_000, 60_000],
  waitCooldownMs: 3 * 60_000,
  wakeAfterMs: 10 * 60_000,
  wakeEveryMs: 30 * 60_000,
  pokeStepMs: 20_000,
  pokeQuietMs: 5 * 60_000,
  quietEveryMs: 60_000,
  maxLines: 8,
}

export const DEFAULT_CONFIG: DirectorConfig = {
  profile: 'plain',
  character: DEFAULT_CHARACTER,
  thinkingMs: 1200,
  longWaitMs: 8000,
  sleepMs: 5 * 60 * 1000,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2000, lost: 2000 },
  cooldownMs: { success: 30_000, error: 10_000, speak: 20_000 },
  welcomeEveryMs: 8 * 60 * 60 * 1000,
  hintDelayMs: 6000,
  disabled: [],
  signalPhrases: false,
  concernEveryMs: 30 * 60_000,
  lens: false,
  lensMs: 3000,
  lensEveryMs: 60_000,
  season: null,
}

export interface DirectorState {
  /** The state to draw, before any substitution the pack may need. */
  state: MascotState
  modifiers: Modifiers
  quiet: boolean
  authenticated: boolean
  /** Whether this page load has already decided about the welcome. */
  greeted: boolean
  lastWelcomeAt: number | null
  lastActivityAt: number
  field: boolean
  reveal: boolean
  danger: boolean
  search: boolean
  browserOffline: boolean
  networkDown: boolean
  /** The requests in flight: id to the start time and whether the panel made it on its own. */
  requests: Record<number, { at: number; background: boolean }>
  longWaitSpoken: boolean
  /** Whether the line "still working" was really said in this wait: it holds the common cooldown, and the line of the lens may follow it. */
  longWaitLine: boolean
  /** Whether the person has been told about the search shortcut, in this or an earlier session. */
  hintSeen: boolean
  /** When the search hint is due, or null while none is planned. */
  hintAt: number | null
  /** Whether a hint was already planned in this page load, so a later page does not plan it again. */
  hintPlanned: boolean
  moment: { kind: Moment; until: number } | null
  cooldownUntil: { success: number; error: number; speak: number }
  /** The tab is not on screen: nothing is said or moved for nobody. */
  hidden: boolean
  /** Whether the yawn before this sleep was already made. */
  yawned: boolean
  /** Until when the character keeps still and quiet after an unsafe state. */
  silentUntil: number
  /** The grumbles of the current wait: the steps tried (0 to 2), the lines spoken, and when the next wait may grumble. */
  waitStep: number
  waitLines: number
  waitCooldownUntil: number
  wakeNextAt: number
  /** The series of clicks: the step reached (0 to 2), when the last one came, and the silence after the third. */
  pokeStep: number
  pokeAt: number
  pokeQuietUntil: number
  quietLineNextAt: number
  /** The remarks said in this page load. */
  lines: number
  /** The indicators of the top bar that are not fine, by key (R-21). Keys and statuses only: never a label, a hint or an address. */
  concern: Map<string, 'warning' | 'error'>
  concernLineNextAt: number
  /** The person's question to the model is in flight. The lens says nothing meanwhile: the mascot would comment on its own request. */
  asking: boolean
  lensNextAt: number
}

export type DirectorInput =
  | { type: 'event'; name: BusEventName; payload: unknown }
  | { type: 'tick' }
  /** Any sign of a person at the keyboard or the mouse; the content of the event is never read. */
  | { type: 'activity' }
  | { type: 'online'; online: boolean }
  | { type: 'modifier'; name: InputModifier; on: boolean }
  /** `announce`: the person has just chosen it on this page, which earns one last remark. */
  | { type: 'quiet'; on: boolean; announce?: boolean }
  /** The tab went out of sight or came back. */
  | { type: 'hidden'; on: boolean }
  /** A series of clicks on the character (the element counts them: three within a moment). */
  | { type: 'poke' }
  /** The question to the language model went out (`on`) or was answered, dropped or failed. The mascot makes the request itself, the bus does not see it. */
  | { type: 'asking'; on: boolean }

export type DirectorEffect =
  | { type: 'speak'; phrase: PhraseKey }
  | { type: 'persist'; lastWelcomeAt: number }
  /** A hint was spoken: the runtime keeps that, so it is not repeated. */
  | { type: 'seen'; hint: HintId }
  /** A short pose; it goes with a remark or comes by itself, and the pack skips the ones it cannot draw. */
  | { type: 'move'; move: MoveId }
  /** A remark about a slow request: the runtime puts it into words in the panel's language (src/lens.ts). */
  | { type: 'lens'; ms: number; timing: RequestTiming }

export interface DirectorResult {
  state: DirectorState
  effects: DirectorEffect[]
  /** When the Director wants a `tick` next, or null when nothing is waiting on time. */
  wakeAt: number | null
}

export interface DirectorInit {
  now: number
  authenticated: boolean
  lastWelcomeAt: number | null
  modifiers?: Partial<Modifiers>
  quiet?: boolean
  browserOffline?: boolean
  hintSeen?: boolean
  hidden?: boolean
}

export function createDirector(init: DirectorInit): DirectorState {
  return {
    state: 'idle',
    modifiers: { disguise: false, dark: false, reduced: false, paused: false, life: false, concern: false, ...init.modifiers },
    quiet: init.quiet ?? false,
    authenticated: init.authenticated,
    greeted: false,
    lastWelcomeAt: init.lastWelcomeAt,
    lastActivityAt: init.now,
    field: false,
    reveal: false,
    danger: false,
    search: false,
    browserOffline: init.browserOffline ?? false,
    networkDown: false,
    requests: {},
    longWaitSpoken: false,
    longWaitLine: false,
    hintSeen: init.hintSeen ?? false,
    hintAt: null,
    hintPlanned: false,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 },
    hidden: init.hidden ?? false,
    yawned: false,
    silentUntil: 0,
    waitStep: 0,
    waitLines: 0,
    waitCooldownUntil: 0,
    wakeNextAt: 0,
    pokeStep: 0,
    pokeAt: 0,
    pokeQuietUntil: 0,
    quietLineNextAt: 0,
    lines: 0,
    concern: new Map(),
    concernLineNextAt: 0,
    asking: false,
    lensNextAt: 0,
  }
}

/** The worst status among the indicators that are not fine, or null when all of them are. */
export function concernLevel(state: DirectorState): 'warning' | 'error' | null {
  let level: 'warning' | 'error' | null = null
  for (const status of state.concern.values()) {
    if (status === 'error') return 'error'
    level = 'warning'
  }
  return level
}

/** The place of the question to the model among the requests in flight: the panel's own ids are positive. */
const ASK_REQUEST = -1

function event<K extends BusEventName>(input: Extract<DirectorInput, { type: 'event' }>, name: K): BusEvents[K] | null {
  return input.name === name ? (input.payload as BusEvents[K]) : null
}

export function reduce(
  prev: DirectorState,
  input: DirectorInput,
  now: number,
  cfg: DirectorConfig = DEFAULT_CONFIG,
): DirectorResult {
  const s: DirectorState = {
    ...prev,
    modifiers: { ...prev.modifiers },
    requests: { ...prev.requests },
    cooldownUntil: { ...prev.cooldownUntil },
    concern: new Map(prev.concern),
  }
  const effects: DirectorEffect[] = []

  // What the input asks of the character; it is decided below, once the state of the moment is known.
  let wokeAfter: number | null = null
  let poked = false
  let announceQuiet = false
  let relief = false
  let noticeWarned = false
  let concernRaised = false
  let lensed: { ms: number; timing: RequestTiming } | null = null
  let lensAfterLongWait = false

  if (s.moment !== null && now >= s.moment.until) s.moment = null

  const off = (id: ReactionId): boolean => cfg.disabled.includes(id)

  const speak = (phrase: PhraseKey): boolean => {
    if (s.quiet || now < s.cooldownUntil.speak) return false
    s.cooldownUntil.speak = now + cfg.cooldownMs.speak
    effects.push({ type: 'speak', phrase })
    return true
  }

  /** A moment gives way to a more important one that is still running. */
  const startMoment = (kind: Moment): boolean => {
    if (s.moment !== null && PRIORITY[s.moment.kind] < PRIORITY[kind]) return false
    s.moment = { kind, until: now + cfg.momentMs[kind] }
    return true
  }

  switch (input.type) {
    case 'activity': {
      const slept = now - s.lastActivityAt - cfg.sleepMs
      if (slept >= 0) wokeAfter = slept
      s.lastActivityAt = now
      s.yawned = false
      break
    }
    case 'hidden':
      s.hidden = input.on
      break
    case 'poke':
      poked = true
      break
    case 'asking':
      s.asking = input.on
      if (input.on) {
        // A question that is waited for is a wait like any other: the character thinks with the person.
        s.requests[ASK_REQUEST] = { at: now, background: false }
      } else {
        delete s.requests[ASK_REQUEST]
        if (Object.keys(s.requests).length === 0) {
          s.longWaitSpoken = false
          s.longWaitLine = false
        }
      }
      break
    case 'online':
      s.browserOffline = !input.online
      if (input.online) s.networkDown = false
      break
    case 'modifier':
      s.modifiers[input.name] = input.on
      break
    case 'quiet':
      announceQuiet = input.on && !s.quiet && input.announce === true
      s.quiet = input.on
      break
    case 'tick':
      break
    case 'event': {
      const page = event(input, 'page:enter')
      if (page !== null) {
        if (page.kind === 'forbidden' && !off('blocked')) startMoment('blocked')
        if (page.kind === 'notFound' && !off('lost')) startMoment('lost')
        if (s.authenticated && page.kind !== 'login' && !s.hintSeen && !s.hintPlanned) {
          s.hintPlanned = true
          s.hintAt = now + cfg.hintDelayMs
        }
        if (s.authenticated && !s.greeted && page.kind !== 'login') {
          s.greeted = true
          const due = s.lastWelcomeAt === null || now - s.lastWelcomeAt >= cfg.welcomeEveryMs
          if (due && !off('welcome') && startMoment('welcome')) {
            s.lastWelcomeAt = now
            effects.push({ type: 'persist', lastWelcomeAt: now })
            const holiday = holidayGreeting()
            if (holiday === null) speak('welcome')
            else if (speak(holiday) && !s.modifiers.paused && !s.modifiers.reduced) effects.push({ type: 'move', move: 'nod' })
          }
        }
      }

      const start = event(input, 'request:start')
      if (start !== null) s.requests[start.id] = { at: now, background: start.background }

      const end = event(input, 'request:end')
      if (end !== null) {
        const started = s.requests[end.id]
        delete s.requests[end.id]
        const saidStillWorking = s.longWaitLine
        if (Object.keys(s.requests).length === 0) {
          s.longWaitSpoken = false
          s.longWaitLine = false
        }
        if (end.ok) {
          s.networkDown = false
          relief = started?.background !== true
          // R-22: the person waited, and the numbers of the server fit what the person saw (a total larger than the wait is not this request's).
          if (started !== undefined && !started.background && end.ms >= cfg.lensMs) {
            const timing = readTiming(end.timing)
            if (timing !== null && timing.total <= end.ms) {
              lensed = { ms: end.ms, timing }
              lensAfterLongWait = saidStillWorking
            }
          }
        } else if (end.error === 'network') {
          s.networkDown = true
        } else if (end.error === 'server' && started?.background !== true) {
          fail()
        }
      }

      const toast = event(input, 'toast')
      if (toast?.level === 'success') succeed()
      if (toast?.level === 'error') fail()

      // R-20: a new notification, by its most important level. A hidden tab is not reacted to: the person sees the bell by themselves.
      const notice = event(input, 'notifications:change')
      if (notice !== null && notice.added > 0 && !s.hidden && !off('notifications')) {
        if (notice.level === 'success') succeed()
        if (notice.level === 'error') fail(false)
        if (notice.level === 'warning') noticeWarned = true
      }

      // R-21: the indicators of the top bar that are not fine. `unknown` and `ok` both mean there is nothing to worry about.
      const indicator = event(input, 'status:change')
      if (indicator !== null && typeof indicator.key === 'string') {
        const before = s.concern.get(indicator.key)
        if (indicator.status === 'warning' || indicator.status === 'error') {
          s.concern.set(indicator.key, indicator.status)
          if (indicator.status === 'error' && before !== 'error') concernRaised = true
        } else {
          s.concern.delete(indicator.key)
        }
      }

      const confirm = event(input, 'confirm:open')
      if (confirm?.destructive === true && !s.danger && !off('danger')) {
        s.danger = true
        speak('danger')
      }
      if (input.name === 'confirm:close') s.danger = false

      if (input.name === 'reveal:open') s.reveal = true
      if (input.name === 'reveal:close') s.reveal = false

      const focus = event(input, 'field:focus')
      if (focus !== null) s.field = focus.sensitive
      if (input.name === 'field:blur') s.field = false

      if (input.name === 'search:open') s.search = true
      if (input.name === 'search:close') s.search = false
      const results = event(input, 'search:results')
      if (results?.empty === true && s.search && !off('shrug')) startMoment('shrug')

      const auth = event(input, 'auth:change')
      if (auth !== null) {
        s.authenticated = auth.authenticated
        if (!auth.authenticated) {
          s.greeted = false
          // What the previous person's top bar said is not for the next one.
          s.concern.clear()
        }
        s.modifiers.disguise = auth.impersonating || auth.rolePreview
      }

      const theme = event(input, 'theme:change')
      if (theme !== null) s.modifiers.dark = theme.theme === 'dark'
      break
    }
  }

  /**
   * R-28: on the day of a holiday itself the greeting is the congratulation. It waits for the same safe moments as the
   * remarks of the character, and with none of them it is the plain greeting that is said.
   */
  function holidayGreeting(): PhraseKey | null {
    const season = cfg.season
    if (season === null || !season.today || cfg.profile !== 'lively' || off('seasons') || s.hidden) return null
    if (UNSAFE.has(prev.state) || now < s.silentUntil) return null
    return `season.${season.id}.greeting`
  }

  /** An error moment, at most once in the cooldown, with a short phrase unless it comes from a notification. */
  function fail(withPhrase = true): void {
    if (off('error') || now < s.cooldownUntil.error) return
    s.cooldownUntil.error = now + cfg.cooldownMs.error
    if (startMoment('error') && withPhrase) speak('error')
  }

  /** A success moment, at most once in the cooldown. */
  function succeed(): void {
    if (off('success') || now < s.cooldownUntil.success) return
    s.cooldownUntil.success = now + cfg.cooldownMs.success
    startMoment('success')
  }

  s.modifiers.concern = s.concern.size > 0 && !off('concern')

  const asleep = now - s.lastActivityAt >= cfg.sleepMs
  const oldest = oldestForeground(s)
  const waited = oldest === null ? 0 : now - oldest

  let best: MascotState = asleep ? 'sleep' : 'idle'
  const consider = (candidate: MascotState): void => {
    if (PRIORITY[candidate] < PRIORITY[best]) best = candidate
  }
  if ((s.field || s.reveal) && !off('privacy')) consider('privacy')
  if (s.danger) consider('danger')
  if ((s.browserOffline || s.networkDown) && !off('offline')) consider('offline')
  if (waited >= cfg.longWaitMs && !off('long-wait')) consider('long-wait')
  else if (waited >= cfg.thinkingMs && !off('thinking')) consider('thinking')
  if (s.search && !off('search')) consider('search')
  if (s.moment !== null) {
    // At equal priority a moment wins over the state it interrupts (a shrug over the search).
    if (PRIORITY[s.moment.kind] <= PRIORITY[best]) best = s.moment.kind
  }
  s.state = best

  if (waited >= cfg.longWaitMs && !s.longWaitSpoken) {
    s.longWaitSpoken = true
    if (!off('long-wait')) s.longWaitLine = speak('long-wait')
  }

  character()
  signals()
  lens()

  if (s.hintAt !== null && now >= s.hintAt) {
    s.hintAt = null
    // A hint is a favour, not news: when it is not the right moment it is dropped for this page load and not counted as seen.
    if (!s.quiet && !off('search') && (best === 'idle' || best === 'sleep')) {
      s.hintSeen = true
      s.cooldownUntil.speak = now + cfg.cooldownMs.speak
      effects.push({ type: 'speak', phrase: 'hint.search' }, { type: 'seen', hint: 'search' })
    }
  }

  return { state: s, effects, wakeAt: nextWake(s, now, cfg, oldest) }

  /**
   * The lines about the companion signals (R-20, R-21). They are off unless the administrator turns them on, and, like the
   * remarks of the character, they wait for a safe moment and a tab someone sees: a line that comes at the wrong time is dropped.
   */
  function signals(): void {
    if (!cfg.signalPhrases || s.hidden || UNSAFE.has(best) || now < s.silentUntil) return
    if (noticeWarned) speak('notification')
    if (concernRaised && !off('concern') && now >= s.concernLineNextAt && speak('concern')) {
      s.concernLineNextAt = now + cfg.concernEveryMs
    }
  }

  /**
   * R-22: one remark about a request the person waited for. It has the same moments as the lines about the signals,
   * and a gap of its own. The line that follows a "still working" line of the same wait does not wait for the common
   * cooldown, which that line has just started: the numbers are the end of the same story.
   */
  function lens(): void {
    if (lensed === null || !cfg.lens || off('lens') || !s.authenticated || s.asking) return
    if (s.quiet || s.hidden || s.modifiers.paused || UNSAFE.has(best) || now < s.silentUntil || now < s.lensNextAt) return
    if (now < s.cooldownUntil.speak && !lensAfterLongWait) return
    s.lensNextAt = now + cfg.lensEveryMs
    s.cooldownUntil.speak = now + cfg.cooldownMs.speak
    effects.push({ type: 'lens', ms: lensed.ms, timing: lensed.timing })
  }

  /**
   * The life and the remarks of the character (CHR-01 to CHR-07). Every one of
   * them waits for a moment that is safe: no secret, danger, offline, error,
   * blocked or lost state now or in the last seconds, and a tab someone sees.
   */
  function character(): void {
    const c = cfg.character
    const silent = UNSAFE.has(best)
    // The silence runs from the moment the state is left, so the step out of it counts as well.
    if (silent || UNSAFE.has(prev.state)) s.silentUntil = now + c.silenceAfterMs
    const steady = !silent && now >= s.silentUntil && !s.hidden
    const moving = cfg.profile !== 'plain' && steady && !s.modifiers.paused && !s.modifiers.reduced
    const talking = cfg.profile === 'lively' && steady
    s.modifiers.life = moving && !off('life')

    const pose = (move: MoveId): void => {
      if (moving) effects.push({ type: 'move', move })
    }
    /** A remark of the character. `general`: it takes the common cooldown of the phrases; the quiet mode holds it back unless it is the last word. */
    const line = (phrase: PhraseKey, general: boolean, lastWord = false): boolean => {
      if (s.lines >= c.maxLines || (s.quiet && !lastWord)) return false
      if (general) {
        if (now < s.cooldownUntil.speak) return false
        s.cooldownUntil.speak = now + cfg.cooldownMs.speak
      }
      s.lines += 1
      effects.push({ type: 'speak', phrase })
      return true
    }

    // The yawn, a moment before the sleep.
    if (moving && !off('life') && !s.yawned && best === 'idle') {
      const sleepAt = s.lastActivityAt + cfg.sleepMs
      if (now >= sleepAt - c.yawnLeadMs && now < sleepAt) {
        s.yawned = true
        pose('yawn')
      }
    }

    // R-25: input after a sleep.
    if (wokeAfter !== null) {
      if (moving && !off('life')) pose('stretch')
      const worthIt = wokeAfter >= c.wakeAfterMs && now >= s.wakeNextAt
      if (talking && !off('grumble') && worthIt && line('grumble.wake', true)) s.wakeNextAt = now + c.wakeEveryMs
    }

    // R-24: a long wait, then the relief.
    if (oldest === null) {
      if (relief && s.waitLines > 0 && talking && !off('grumble')) line('grumble.relief', true)
      if (s.waitLines > 0) s.waitCooldownUntil = now + c.waitCooldownMs
      s.waitStep = 0
      s.waitLines = 0
    } else if (talking && !off('grumble')) {
      const grumble = (phrase: PhraseKey, move: MoveId): void => {
        if (now >= s.waitCooldownUntil && line(phrase, true)) {
          s.waitLines += 1
          pose(move)
        }
      }
      if (s.waitStep < 2 && waited >= c.waitStepsMs[1]) {
        s.waitStep = 2
        grumble('grumble.wait-long', 'huff')
      } else if (s.waitStep < 1 && waited >= c.waitStepsMs[0]) {
        s.waitStep = 1
        grumble('grumble.wait', 'squint')
      }
    }

    // R-26: a series of clicks on the character. The person started it, so the common cooldown does not hold it back.
    if (poked && talking && !off('poke') && now >= s.pokeQuietUntil) {
      const step = s.pokeStep > 0 && now - s.pokeAt <= c.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1
      // R-28: in the window of a season the answers are festive, and the pose is a nod; the steps and the silence are the same.
      const season = off('seasons') ? null : cfg.season
      const answer: PhraseKey = season === null ? (`grumble.poke.${step}` as PhraseKey) : `season.${season.id}.poke`
      if (line(answer, false)) {
        s.pokeAt = now
        s.pokeStep = step
        if (step === 3) {
          s.pokeStep = 0
          s.pokeQuietUntil = now + c.pokeQuietMs
        }
        pose(season === null ? 'huff' : 'nod')
      }
    }

    // R-27: the person has just switched the quiet mode on.
    if (announceQuiet && talking && !off('grumble') && now >= s.quietLineNextAt && line('grumble.quiet', false, true)) {
      s.quietLineNextAt = now + c.quietEveryMs
      pose('nod')
    }
  }
}

function oldestForeground(s: DirectorState): number | null {
  let oldest: number | null = null
  for (const request of Object.values(s.requests)) {
    if (request.background) continue
    if (oldest === null || request.at < oldest) oldest = request.at
  }
  return oldest
}

function nextWake(s: DirectorState, now: number, cfg: DirectorConfig, oldest: number | null): number | null {
  const times: number[] = []
  if (s.moment !== null) times.push(s.moment.until)
  if (oldest !== null) {
    times.push(oldest + cfg.thinkingMs, oldest + cfg.longWaitMs)
  }
  times.push(s.lastActivityAt + cfg.sleepMs)
  if (s.hintAt !== null) times.push(s.hintAt)
  if (cfg.profile !== 'plain') {
    if (!s.yawned) times.push(s.lastActivityAt + cfg.sleepMs - cfg.character.yawnLeadMs)
    // The character comes back to life when the silence after an unsafe state is over.
    times.push(s.silentUntil)
  }
  if (cfg.profile === 'lively' && oldest !== null) times.push(oldest + cfg.character.waitStepsMs[0], oldest + cfg.character.waitStepsMs[1])
  const future = times.filter((t) => t > now)
  return future.length === 0 ? null : Math.min(...future)
}
