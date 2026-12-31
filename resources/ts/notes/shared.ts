import type { NotesKit } from '../notesKit'

export interface Shared {
  kit: NotesKit
  call: NotesKit['call']
  /** The time of the server's clock, as far as the last answer told it. */
  now(): number
  clock(serverTime: unknown): void
  /** Takes the words of the card from an answer of the API. */
  adopt(texts: unknown): void
  /** A word of the card with its `:placeholders` filled in. */
  t(key: string, params?: Record<string, string | number>): string
  /** Follows a promise so that an error in it ends the mascot and not the page (BHV-04). */
  run(work: Promise<void>): void
}

export function createShared(kit: NotesKit): Shared {
  let offset = 0
  let words: Record<string, string> = {}
  // Until the first answer has brought the words, the few the runtime has stand in.
  const fallback: Record<string, string> = {
    title: kit.labels.title,
    close: kit.labels.close,
    'error.load': kit.labels.unavailable,
    'error.save': kit.labels.unavailable,
    'error.throttle': kit.labels.unavailable,
  }
  return {
    kit,
    call: (method, action, body) => kit.call(method, action, body),
    now: () => Date.now() + offset,
    clock(serverTime) {
      const ms = typeof serverTime === 'string' ? Date.parse(serverTime) : NaN
      if (!Number.isNaN(ms)) offset = ms - Date.now()
    },
    adopt(texts) {
      if (typeof texts !== 'object' || texts === null) return
      const next: Record<string, string> = {}
      for (const [key, value] of Object.entries(texts)) if (typeof value === 'string') next[key] = value
      if (Object.keys(next).length > 0) words = next
    },
    t: (key, params = {}) =>
      (words[key] ?? fallback[key] ?? '').replace(/:(\w+)/g, (whole, name: string) => (name in params ? String(params[name]) : whole)),
    run(work) {
      work.catch(
        kit.safe((error: unknown) => {
          throw error
        }),
      )
    },
  }
}
