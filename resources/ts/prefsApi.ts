import type { Corner } from './config'

/**
 * The person's own settings on the server: the actions `show` (GET) and `update` (PUT) under the path the
 * config gives (the controller `mascot_prefs` of the panel's API). It is the mascot's
 * only call of its own (SAF-02), made with the session's cookie like the
 * panel's own, and the CSRF token the way the panel's client sends it.
 *
 * Every call answers the prefs the server holds, or null when anything went
 * wrong (the network, a 401, the demo's 403, a locked panel, a bad answer):
 * the mascot then keeps the choice in the browser and shows no error (CTL-06).
 */
export interface PrefsPatch {
  enabled?: boolean | null
  quiet?: boolean | null
  paused?: boolean | null
  corner?: Corner | null
  /** Epoch milliseconds, or null to end the do not disturb mode. */
  dnd_until?: number | null
  seen?: string[]
}

export type ServerPrefs = Record<string, unknown>

function cookie(name: string): string | null {
  for (const part of document.cookie.split('; ')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at) === name) return part.slice(at + 1)
  }
  return null
}

/** The token as the panel's client finds it: the cookie, which is always current, then the page's meta tag. */
export function csrf(): Record<string, string> {
  const fromCookie = cookie('XSRF-TOKEN')
  if (fromCookie !== null) {
    try {
      return { 'X-XSRF-TOKEN': decodeURIComponent(fromCookie) }
    } catch {
      return {}
    }
  }
  const meta = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
  return meta ? { 'X-CSRF-TOKEN': meta } : {}
}

export class PrefsApi {
  constructor(
    private readonly base: string,
    private readonly locale: () => string,
  ) {}

  get(): Promise<ServerPrefs | null> {
    return this.#call('GET', 'show')
  }

  put(patch: PrefsPatch): Promise<ServerPrefs | null> {
    return this.#call('PUT', 'update', patch)
  }

  async #call(method: 'GET' | 'PUT', action: 'show' | 'update', body?: PrefsPatch): Promise<ServerPrefs | null> {
    try {
      const response = await fetch(`${this.base}/${action}`, {
        method,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Admin-Locale': this.locale(),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json', ...csrf() }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
      if (!response.ok) return null
      const json: unknown = await response.json()
      const payload = typeof json === 'object' && json !== null ? (json as Record<string, unknown>)['payload'] : null
      const prefs = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>)['prefs'] : null
      return typeof prefs === 'object' && prefs !== null && !Array.isArray(prefs) ? (prefs as ServerPrefs) : null
    } catch {
      return null
    }
  }
}
