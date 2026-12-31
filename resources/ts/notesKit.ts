/**
 * What the runtime and the notes module (ADR-010) say to each other. Types only: the module is its own file and imports
 * no value from the runtime, so that the build makes no chunk the two share.
 *
 * The text of a note travels between the person's browser and the server of the panel and nowhere else (SAF-13): the
 * kit has no way to hand it to the bus, the Director or the storage.
 */

export type NotesMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** The answer of one call of the notes API: the status (0 when the network failed) and the body, when it was JSON. */
export interface NotesAnswer {
  status: number
  payload: Record<string, unknown> | null
}

/** A note as the server sends it; `text` and `title` are null for a note whose text cannot be read. */
export interface NoteRow {
  id: number
  title: string | null
  text: string | null
  remind_at: string | null
  reminded: boolean
  unreadable: boolean
}

/** The few words the runtime already has, for the moments before the words of the card have come from the server. */
export interface NotesLabels {
  title: string
  close: string
  unavailable: string
}

export interface NotesCardSpec {
  title: string
  closeLabel: string
  /** Called once when the card is gone, whatever closed it. */
  onClose(): void
}

export interface NotesKit {
  labels: NotesLabels
  locale(): string
  /** One call of the notes API, with the session's cookie, the token of the panel and the language of the page. */
  call(method: NotesMethod, action: string, body?: unknown): Promise<NotesAnswer>
  /** A handler that cannot take the page down: an error in it ends the mascot, not the panel (BHV-04). */
  safe<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void
  /** Adds a stylesheet to the shadow root of the mascot; it stays through a redraw of the character. */
  styles(css: string): void
  /** Opens the card of the notes and returns the place to fill, or null while no character is drawn. */
  card(spec: NotesCardSpec): HTMLElement | null
  closeCard(): void
  /** The layer the reminders are drawn in: a live region that takes no focus. Null while no character is drawn. */
  layer(): HTMLElement | null
  /** Puts the focus back where the person was working: the card of the notes when it is open, else the character's button. */
  refocus(): void
  /** Whether a reminder may be shown now: a moment that is safe for the character (CHR-06), no menu and no card of the help. */
  canNotify(): boolean
}

export interface NotesHandle {
  /** Opens the card, on the form of a note when its identifier is given. */
  open(id?: number): void
  /** Takes the timers, the listeners, the card and the reminders away. */
  stop(): void
}

export interface NotesModule {
  start(kit: NotesKit): NotesHandle
}
