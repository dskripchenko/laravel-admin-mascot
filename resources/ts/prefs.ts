/**
 * The person's own choices and where they live.
 *
 * Two places hold them. The server keeps them per person (the controller `mascot_prefs`),
 * so they follow the person to another browser. The browser's storage keeps
 * the choices the server cannot: a guest's, a locked panel's, and any write
 * the server refused or never answered (CTL-06).
 *
 * The rule is one: a value in the browser wins while it is set, and it is
 * cleared once the server has taken the same choice. So a choice shows at once
 * (the value is set before the request goes), and a failure leaves it where it
 * is without an error on the screen.
 */
import { cornerOf, type Corner } from './config'
import type { PrefsPatch, ServerPrefs } from './prefsApi'
import type { HintId } from './reactions'
import { savePrefs, type LocalPrefs } from './storage'

export interface PrefsView {
  quiet: boolean
  paused: boolean
  hidden: boolean
}

/** What the server says about the person; `enabled` false is the person's "hide" kept on the server. */
export interface ServerState {
  enabled: boolean
  quiet: boolean
  paused: boolean
  /** The corner in force for this person on the server: their own choice, or the administrator's. */
  corner: Corner
  seen: readonly string[]
}

export interface PrefsWriter {
  put(patch: PrefsPatch): Promise<ServerPrefs | null>
}

export interface PrefsDeps {
  /** null when nothing can be written to the server: a guest, or a panel with locked settings. */
  api: PrefsWriter | null
  server: ServerState
  quietForced: boolean
  /** The administrator has locked the personal settings: only "pause" and "hide" are the person's, and only in the browser. */
  locked: boolean
  local: LocalPrefs
  onChange: (view: PrefsView) => void
  save?: (prefs: LocalPrefs) => void
}

type Key = 'quiet' | 'paused' | 'hidden'

/** A choice kept in the browser until the server has taken the same one. */
type Choice = { key: Key; value: boolean } | { key: 'corner'; value: Corner }

export function serverState(
  source: ServerPrefs | Record<string, unknown>,
  quietFallback = false,
  cornerFallback: Corner = 'bottom-right',
): ServerState {
  return {
    enabled: source['enabled'] !== false,
    quiet: typeof source['quiet'] === 'boolean' ? source['quiet'] : quietFallback,
    paused: source['paused'] === true,
    corner: cornerOf(source['corner']) ?? cornerFallback,
    seen: Array.isArray(source['seen']) ? source['seen'].filter((id): id is string => typeof id === 'string') : [],
  }
}

export class PrefsModel {
  #api: PrefsWriter | null
  #server: ServerState
  #quietForced: boolean
  #locked: boolean
  #local: LocalPrefs
  readonly #onChange: (view: PrefsView) => void
  readonly #save: (prefs: LocalPrefs) => void
  #queue: Promise<void> = Promise.resolve()

  constructor(deps: PrefsDeps) {
    this.#api = deps.api
    this.#server = deps.server
    this.#quietForced = deps.quietForced
    this.#locked = deps.locked
    this.#local = { ...deps.local, seen: [...deps.local.seen] }
    this.#onChange = deps.onChange
    this.#save = deps.save ?? savePrefs
  }

  view(): PrefsView {
    return {
      quiet: this.#quietForced || (this.canQuiet ? (this.#local.quiet ?? this.#server.quiet) : this.#server.quiet),
      paused: this.#local.paused ?? this.#server.paused,
      hidden: this.#local.hidden ?? !this.#server.enabled,
    }
  }

  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet(): boolean {
    return !this.#quietForced && !this.#locked
  }

  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner(): Corner {
    return this.#locked ? this.#server.corner : (this.#local.corner ?? this.#server.corner)
  }

  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove(): boolean {
    return !this.#locked
  }

  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote(): boolean {
    return this.#api !== null
  }

  isSeen(hint: HintId): boolean {
    return this.#server.seen.includes(hint) || this.#local.seen.includes(hint)
  }

  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(deps: Pick<PrefsDeps, 'api' | 'server' | 'quietForced' | 'locked'>, saved = false): void {
    if (saved && this.#local.corner !== null && deps.server.corner !== this.#server.corner) {
      this.#local.corner = null
      this.#save(this.#local)
    }
    this.#api = deps.api
    this.#server = deps.server
    this.#quietForced = deps.quietForced
    this.#locked = deps.locked
    this.#onChange(this.view())
  }

  toggle(key: 'quiet' | 'paused'): void {
    if (key === 'quiet' && !this.canQuiet) return
    this.#choose(key, !this.view()[key])
  }

  setHidden(hidden: boolean): void {
    this.#choose('hidden', hidden)
  }

  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(corner: Corner): void {
    if (!this.canMove || corner === this.corner) return
    this.#local.corner = corner
    this.#onChange(this.view())

    if (this.#api === null) {
      this.#save(this.#local)
      return
    }
    void this.#enqueue({ corner }, { key: 'corner', value: corner })
  }

  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(hint: HintId): void {
    if (this.isSeen(hint)) return
    this.#local.seen = [...this.#local.seen, hint]
    this.#save(this.#local)
    if (this.#api !== null) void this.#enqueue({ seen: [hint] }, null)
  }

  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(until: number | null): Promise<void> {
    return this.#api === null ? Promise.resolve() : this.#enqueue({ dnd_until: until }, null)
  }

  /** Resolves when every write sent so far has been answered. */
  settled(): Promise<void> {
    return this.#queue
  }

  #choose(key: Key, value: boolean): void {
    this.#local[key] = value
    this.#onChange(this.view())

    if (this.#api === null) {
      this.#save(this.#local)
      return
    }
    // "Hidden" is the server's `enabled`, the other way round.
    const patch: PrefsPatch = key === 'hidden' ? { enabled: !value } : { [key]: value }
    void this.#enqueue(patch, { key, value })
  }

  #enqueue(patch: PrefsPatch, choice: Choice | null): Promise<void> {
    const api = this.#api
    this.#queue = this.#queue.then(async () => {
      const prefs = api === null ? null : await api.put(patch)
      if (prefs === null) {
        // The choice stays in the browser.
        this.#save(this.#local)
        return
      }
      this.#server = serverState(prefs, this.#server.quiet, this.#server.corner)
      if (choice !== null && this.#local[choice.key] === choice.value) {
        this.#local[choice.key] = null
        this.#save(this.#local)
      }
      // A browser is shared: what the server holds for this person must not stay behind for the next one.
      const unsent = this.#local.seen.filter((hint) => !this.#server.seen.includes(hint))
      if (unsent.length !== this.#local.seen.length) {
        this.#local.seen = unsent
        this.#save(this.#local)
      }
      this.#onChange(this.view())
    })
    return this.#queue
  }
}
