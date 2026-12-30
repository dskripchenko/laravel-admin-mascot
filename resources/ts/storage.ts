import { cornerOf, type Corner } from './config'

/**
 * What the person has chosen in this browser only (CTL-06, PRS-05). It is the
 * only place for a guest on the sign-in page, for a panel whose administrator
 * has locked the settings, and for a write the server refused (the demo's
 * read-only mode). Storage may be missing or refuse to write (a private
 * window, a full quota): the mascot then forgets between page loads.
 *
 * null means "no choice of my own here": the value comes from the server.
 */
export interface LocalPrefs {
  quiet: boolean | null
  paused: boolean | null
  hidden: boolean | null
  /** The corner the person dragged the mascot to, or null while no drag of theirs stands. */
  corner: Corner | null
  /** Hints shown to this browser, for the cases the server cannot keep them. */
  seen: string[]
}

const PREFS_KEY = 'admin-mascot:prefs:v1'
const WELCOME_KEY = 'admin-mascot:welcome-at:v1'

export const DEFAULT_PREFS: LocalPrefs = { quiet: null, paused: null, hidden: null, corner: null, seen: [] }

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function choice(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

export function loadPrefs(): LocalPrefs {
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(PREFS_KEY) ?? 'null')
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_PREFS }
    const source = parsed as Record<string, unknown>
    return {
      quiet: choice(source['quiet']),
      paused: choice(source['paused']),
      hidden: choice(source['hidden']),
      corner: cornerOf(source['corner']),
      seen: Array.isArray(source['seen']) ? source['seen'].filter((id): id is string => typeof id === 'string') : [],
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function savePrefs(prefs: LocalPrefs): void {
  try {
    storage()?.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Nothing to do: the setting lasts until the page is closed.
  }
}

export function loadWelcomeAt(): number | null {
  try {
    const value = Number(storage()?.getItem(WELCOME_KEY))
    return Number.isFinite(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

export function saveWelcomeAt(at: number): void {
  try {
    storage()?.setItem(WELCOME_KEY, String(at))
  } catch {
    // See savePrefs.
  }
}
