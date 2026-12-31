/**
 * A stand-in for the runtime's kit and for the notes API, for the tests of the notes module: a server that keeps the
 * notes in memory and answers like the controller does (status codes and keys of ADR-010), and a kit that records what
 * the module asked of the runtime.
 */
import { vi } from 'vitest'
import type { NoteRow, NotesAnswer, NotesKit, NotesMethod } from '../notesKit'

export const WORDS: Record<string, string> = {
  title: 'Notes',
  new: 'New note',
  empty: 'No notes yet',
  nothing_found: 'Nothing found',
  filter: 'Search the notes',
  list: 'Your notes',
  text: 'Note',
  text_hint: 'The first line is the title.',
  counter: ':n of :max characters',
  count: ':n of :max notes',
  remind: 'Remind me',
  remind_clear: 'Clear the reminder',
  remind_at: 'Reminder: :time',
  time_passed: 'The time has passed',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  delete_confirm: 'Delete this note?',
  close: 'Close',
  unreadable: 'This note cannot be read.',
  footer: 'Reminders work while the panel is open.',
  'reminder.title': 'Reminder',
  'reminder.snooze_10': 'In 10 minutes',
  'reminder.snooze_hour': 'In an hour',
  'reminder.snooze_tomorrow': 'Until tomorrow',
  'reminder.open': 'Open the note',
  'reminder.close': 'Close',
  'missed.text': 'Reminders missed: :n',
  'missed.open': 'Open the notes',
  'missed.close': 'Close',
  'error.save': 'Could not save the note.',
  'error.load': 'Could not load the notes.',
  'error.throttle': 'Too many requests, try again later.',
}

export interface Stored {
  id: number
  text: string | null
  remind_at: string | null
  reminded: boolean
}

export interface Call {
  method: NotesMethod
  action: string
  body: unknown
}

const answer = (status: number, payload: Record<string, unknown> | null): NotesAnswer => ({ status, payload })
const failure = (status: number, errorKey: string, message: string): NotesAnswer => answer(status, { errorKey, message })
const titleOf = (text: string): string => text.trim().split('\n')[0] ?? ''

/** The notes of one person, kept in memory, and the answers of the controller. The browser's clock is the server's unless `skew` says otherwise. */
export class FakeServer {
  notes: Stored[] = []
  nextId = 1
  /** How far the server's clock is ahead of the browser's. */
  skew = 0
  /** A status every call gets instead of its answer, to play a failure. */
  down: number | null = null
  readonly calls: Call[] = []
  /** Calls that came to a stop: a promise the test lets go of later. */
  hold: Promise<void> | null = null

  add(text: string | null, remindAt: string | null = null, reminded = false): Stored {
    const note = { id: this.nextId++, text, remind_at: remindAt, reminded }
    this.notes.push(note)
    return note
  }

  now(): number {
    return Date.now() + this.skew
  }

  row(note: Stored): NoteRow {
    return {
      id: note.id,
      title: note.text === null ? null : titleOf(note.text),
      text: note.text,
      remind_at: note.remind_at,
      reminded: note.reminded,
      unreadable: note.text === null,
    }
  }

  async handle(method: NotesMethod, action: string, body?: unknown): Promise<NotesAnswer> {
    this.calls.push({ method, action, body })
    if (this.hold !== null) await this.hold
    if (this.down !== null) return this.down === 0 ? answer(0, null) : failure(this.down, 'x', 'Server said so')
    const input = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
    const id = typeof input['id'] === 'number' ? input['id'] : -1
    const found = this.notes.find((note) => note.id === id)

    if (action === 'index') {
      return answer(200, { notes: [...this.notes].reverse().map((n) => this.row(n)), limit: 20, title_max: 60, text_max: 300, texts: WORDS })
    }
    if (action === 'due') {
      const reminders = this.notes
        .filter((note) => note.remind_at !== null && !note.reminded)
        .map((note) => ({ id: note.id, at: note.remind_at as string }))
      return answer(200, { now: new Date(this.now()).toISOString(), reminders, texts: WORDS })
    }
    if (action === 'store' || action === 'update') {
      const text = typeof input['text'] === 'string' ? input['text'].trim() : ''
      if (text === '') return failure(422, 'note_title_empty', 'The first line of the note is its title and cannot be empty.')
      if ([...text].length > 300) return failure(422, 'note_too_long', 'The note is longer than 300 characters.')
      const given = Object.hasOwn(input, 'remind_at')
      const at = typeof input['remind_at'] === 'string' ? input['remind_at'] : null
      if (at !== null && Date.parse(at) <= this.now()) return failure(422, 'remind_in_past', 'The reminder time must be in the future.')
      if (action === 'store') {
        if (this.notes.length >= 20) return failure(422, 'notes_limit', 'You already have 20 notes.')
        const note = this.add(text, at)
        return answer(200, { note: this.row(note) })
      }
      if (found === undefined) return failure(404, 'not_found', 'Not found')
      found.text = text
      if (given) {
        found.remind_at = at
        found.reminded = false
      }
      return answer(200, { note: this.row(found) })
    }
    if (action === 'destroy') {
      if (found === undefined) return failure(404, 'not_found', 'Not found')
      this.notes = this.notes.filter((note) => note !== found)
      return answer(200, { deleted: true })
    }
    if (action === 'claim') {
      const ids = Array.isArray(input['ids']) ? (input['ids'] as number[]) : []
      const claimed = this.notes.filter(
        (note) => ids.includes(note.id) && !note.reminded && note.remind_at !== null && Date.parse(note.remind_at) <= this.now() + 2000,
      )
      for (const note of claimed) note.reminded = true
      return answer(200, { claimed: claimed.map((note) => ({ id: note.id, title: note.text === null ? null : titleOf(note.text) })) })
    }
    if (action === 'snooze') {
      if (found === undefined) return failure(404, 'not_found', 'Not found')
      const at = typeof input['at'] === 'string' ? Date.parse(input['at']) : NaN
      if (Number.isNaN(at) || at <= this.now() || at > this.now() + 3 * 86_400_000) return failure(422, 'remind_invalid', 'The reminder time is not valid.')
      found.remind_at = input['at'] as string
      found.reminded = false
      return answer(200, { note: this.row(found) })
    }
    return failure(404, 'not_found', 'Not found')
  }
}

export interface Kit {
  kit: NotesKit
  server: FakeServer
  /** The place reminders are drawn in. */
  layer: HTMLElement
  /** The place of the card that is open, or null. */
  body(): HTMLElement | null
  /** What the runtime says about a safe moment. */
  safe: { value: boolean }
  /** How many times the card was asked for and how many times it was closed by the module. */
  closed: ReturnType<typeof vi.fn<() => void>>
  /** How many times the module asked for the focus to be put back. */
  refocused: ReturnType<typeof vi.fn<() => void>>
  css: string[]
  /** What the module did that should have ended the mascot. */
  crashes: unknown[]
  /** Whether a layer exists at all (a character that is not drawn has none). */
  noLayer(): void
}

export function fakeKit(server = new FakeServer()): Kit {
  let layer: HTMLElement | null = document.createElement('div')
  document.body.append(layer)
  let body: HTMLElement | null = null
  let onClose: (() => void) | null = null
  const closed = vi.fn<() => void>()
  const refocused = vi.fn<() => void>()
  const crashes: unknown[] = []
  const safe = { value: true }
  const css: string[] = []
  const close = (): void => {
    const done = onClose
    body?.remove()
    body = null
    onClose = null
    done?.()
  }
  const kit: NotesKit = {
    labels: { title: 'Notes', close: 'Close', unavailable: 'Notes are not available now.' },
    locale: () => 'en',
    call: (method, action, payload) => server.handle(method, action, payload),
    safe:
      <A extends unknown[]>(fn: (...args: A) => void) =>
      (...args: A) => {
        try {
          fn(...args)
        } catch (error) {
          crashes.push(error)
        }
      },
    styles: (sheet) => void css.push(sheet),
    card: (spec) => {
      close()
      body = document.createElement('div')
      body.setAttribute('data-testid', 'mascot-card-body')
      document.body.append(body)
      onClose = () => {
        closed()
        spec.onClose()
      }
      return body
    },
    closeCard: close,
    layer: () => layer,
    refocus: refocused,
    canNotify: () => safe.value,
  }
  return {
    kit,
    server,
    get layer() {
      return layer as HTMLElement
    },
    body: () => body,
    safe,
    closed,
    refocused,
    css,
    crashes,
    noLayer() {
      layer?.remove()
      layer = null
    },
  } as Kit
}

/** Lets the promises that are already settled run their continuations, and the timers due now. */
export async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0)
}

export const MINUTE = 60_000
export const iso = (ms: number): string => new Date(ms).toISOString()

/** The elements of the card or of the layer by their test id. */
export function pick(root: ParentNode | null, id: string): HTMLElement | null {
  return root?.querySelector(`[data-testid="${id}"]`) ?? null
}

export function pickAll(root: ParentNode | null, id: string): HTMLElement[] {
  return Array.from(root?.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`) ?? [])
}

export function type(field: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
}
