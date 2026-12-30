/**
 * The Director decides what the mascot does. It is a pure function: the state
 * and an input go in, the next state and a list of effects come out, and time
 * is passed from outside, so a test runs a whole afternoon in a millisecond.
 *
 * It sees event types and technical numbers only (ADR-004). Nothing here reads
 * what a person typed, searched for or was shown.
 */
import type { BusEventName, BusEvents } from './contract'
import type { HintId, ReactionId } from './reactions'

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

/** A state that lasts a set time and then goes away by itself. */
export type Moment = 'success' | 'error' | 'welcome' | 'shrug' | 'blocked' | 'lost'

export type PhraseKey = 'welcome' | 'long-wait' | 'error' | 'danger' | 'hint.search'

export interface Modifiers {
  disguise: boolean
  dark: boolean
  reduced: boolean
  paused: boolean
}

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

export interface DirectorConfig {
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
}

export const DEFAULT_CONFIG: DirectorConfig = {
  thinkingMs: 1200,
  longWaitMs: 8000,
  sleepMs: 5 * 60 * 1000,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2000, lost: 2000 },
  cooldownMs: { success: 30_000, error: 10_000, speak: 20_000 },
  welcomeEveryMs: 8 * 60 * 60 * 1000,
  hintDelayMs: 6000,
  disabled: [],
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
  /** Whether the person has been told about the search shortcut, in this or an earlier session. */
  hintSeen: boolean
  /** When the search hint is due, or null while none is planned. */
  hintAt: number | null
  /** Whether a hint was already planned in this page load, so a later page does not plan it again. */
  hintPlanned: boolean
  moment: { kind: Moment; until: number } | null
  cooldownUntil: { success: number; error: number; speak: number }
}

export type DirectorInput =
  | { type: 'event'; name: BusEventName; payload: unknown }
  | { type: 'tick' }
  /** Any sign of a person at the keyboard or the mouse; the content of the event is never read. */
  | { type: 'activity' }
  | { type: 'online'; online: boolean }
  | { type: 'modifier'; name: keyof Modifiers; on: boolean }
  | { type: 'quiet'; on: boolean }

export type DirectorEffect =
  | { type: 'speak'; phrase: PhraseKey }
  | { type: 'persist'; lastWelcomeAt: number }
  /** A hint was spoken: the runtime keeps that, so it is not repeated. */
  | { type: 'seen'; hint: HintId }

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
}

export function createDirector(init: DirectorInit): DirectorState {
  return {
    state: 'idle',
    modifiers: { disguise: false, dark: false, reduced: false, paused: false, ...init.modifiers },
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
    hintSeen: init.hintSeen ?? false,
    hintAt: null,
    hintPlanned: false,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 },
  }
}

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
  }
  const effects: DirectorEffect[] = []

  if (s.moment !== null && now >= s.moment.until) s.moment = null

  const off = (id: ReactionId): boolean => cfg.disabled.includes(id)

  const speak = (phrase: PhraseKey): void => {
    if (s.quiet || now < s.cooldownUntil.speak) return
    s.cooldownUntil.speak = now + cfg.cooldownMs.speak
    effects.push({ type: 'speak', phrase })
  }

  /** A moment gives way to a more important one that is still running. */
  const startMoment = (kind: Moment): boolean => {
    if (s.moment !== null && PRIORITY[s.moment.kind] < PRIORITY[kind]) return false
    s.moment = { kind, until: now + cfg.momentMs[kind] }
    return true
  }

  switch (input.type) {
    case 'activity':
      s.lastActivityAt = now
      break
    case 'online':
      s.browserOffline = !input.online
      if (input.online) s.networkDown = false
      break
    case 'modifier':
      s.modifiers[input.name] = input.on
      break
    case 'quiet':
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
            speak('welcome')
          }
        }
      }

      const start = event(input, 'request:start')
      if (start !== null) s.requests[start.id] = { at: now, background: start.background }

      const end = event(input, 'request:end')
      if (end !== null) {
        const started = s.requests[end.id]
        delete s.requests[end.id]
        if (Object.keys(s.requests).length === 0) s.longWaitSpoken = false
        if (end.ok) {
          s.networkDown = false
        } else if (end.error === 'network') {
          s.networkDown = true
        } else if (end.error === 'server' && started?.background !== true) {
          fail()
        }
      }

      const toast = event(input, 'toast')
      if (toast?.level === 'success' && !off('success') && now >= s.cooldownUntil.success) {
        s.cooldownUntil.success = now + cfg.cooldownMs.success
        startMoment('success')
      }
      if (toast?.level === 'error') fail()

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
        if (!auth.authenticated) s.greeted = false
        s.modifiers.disguise = auth.impersonating || auth.rolePreview
      }

      const theme = event(input, 'theme:change')
      if (theme !== null) s.modifiers.dark = theme.theme === 'dark'
      break
    }
  }

  /** An error moment, at most once in the cooldown, with a short phrase. */
  function fail(): void {
    if (off('error') || now < s.cooldownUntil.error) return
    s.cooldownUntil.error = now + cfg.cooldownMs.error
    if (startMoment('error')) speak('error')
  }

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
    if (!off('long-wait')) speak('long-wait')
  }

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
  const future = times.filter((t) => t > now)
  return future.length === 0 ? null : Math.min(...future)
}
