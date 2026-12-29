/**
 * The person's own settings, kept in the browser (CTL-06). Storage may be
 * missing or refuse to write (a private window, a full quota): the mascot then
 * simply forgets between page loads.
 */
export interface Prefs {
  quiet: boolean
  paused: boolean
  hidden: boolean
}

const PREFS_KEY = 'admin-mascot:prefs:v1'
const WELCOME_KEY = 'admin-mascot:welcome-at:v1'

export const DEFAULT_PREFS: Prefs = { quiet: false, paused: false, hidden: false }

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadPrefs(): Prefs {
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(PREFS_KEY) ?? 'null')
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_PREFS }
    const source = parsed as Record<string, unknown>
    return {
      quiet: source['quiet'] === true,
      paused: source['paused'] === true,
      hidden: source['hidden'] === true,
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function savePrefs(prefs: Prefs): void {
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
