import { csrf } from './prefsApi'
import type { NotesAnswer, NotesMethod } from './notesKit'

/**
 * One call of the notes API (the controller `mascot_notes`) under the path the config gives. Like the call of the person's
 * own settings it goes with the session's cookie and the panel's token. The text of a note is in the body, never in the
 * address (SAF-13). An answer that is not JSON has no payload; a network failure has status 0.
 */
export async function callNotes(api: string, locale: string, method: NotesMethod, action: string, body?: unknown): Promise<NotesAnswer> {
  try {
    const response = await fetch(`${api}/${action}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Admin-Locale': locale,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json', ...csrf() }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    let json: unknown = null
    try {
      json = await response.json()
    } catch {
      // Not JSON: the status alone tells.
    }
    const payload = typeof json === 'object' && json !== null ? (json as Record<string, unknown>)['payload'] : null
    return { status: response.status, payload: typeof payload === 'object' && payload !== null && !Array.isArray(payload) ? (payload as Record<string, unknown>) : null }
  } catch {
    return { status: 0, payload: null }
  }
}
