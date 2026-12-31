import { el } from './dom'
import type { Shared } from './shared'
import { snoozeAt, type Snooze } from './time'

export interface Reminders {
  /** Takes the times of the reminders from the notes the card holds (it knows them all). */
  replace(notes: ReadonlyArray<{ id: number; remind_at: string | null; reminded: boolean }>): void
  stop(): void
}

interface Due {
  id: number
  at: number
  /** The time had passed before the panel was opened: it goes to the summary, not to a card of its own. */
  late: boolean
}

/** The longest a timer may wait: a larger delay fires at once. */
const MAX_TIMER_MS = 2 ** 31 - 1
/** While a reminder may not show, one look every so often (ADR-010, item 14). */
const POLL_MS = 3000
/** After a failed hand-over the next try waits this long, or comes with the tab. */
const RETRY_MS = 30_000

const SNOOZES: ReadonlyArray<readonly [Snooze, string, string]> = [
  ['10m', 'reminder.snooze_10', 'mascot-reminder-snooze-10m'],
  ['1h', 'reminder.snooze_hour', 'mascot-reminder-snooze-1h'],
  ['tomorrow', 'reminder.snooze_tomorrow', 'mascot-reminder-snooze-tomorrow'],
]

/**
 * The reminders (NTE-05 to NTE-08, ADR-010): one timer for the nearest, never a periodic one. The text of a note comes
 * only with the hand-over of its reminder (the title), and goes away with the card of the reminder.
 */
export function createReminders(s: Shared, openNotes: (id?: number) => void): Reminders {
  let queue: Due[] = []
  let timer: ReturnType<typeof setTimeout> | null = null
  let stopped = false
  let synced = false
  let busy = false
  const cards = new Set<HTMLElement>()

  const wait = (ms: number): void => {
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(s.kit.safe(wake), Math.min(Math.max(0, ms), MAX_TIMER_MS))
  }
  const plan = (): void => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    const next = queue[0]
    if (!stopped && next !== undefined) wait(next.at - s.now())
  }
  const set = (items: Due[]): void => {
    queue = items.sort((a, b) => a.at - b.at || a.id - b.id)
    plan()
  }

  /** The timer went off: a hidden tab hands nothing over, the visible one does when it is seen again. */
  function wake(): void {
    timer = null
    if (!document.hidden) deliver()
  }

  function deliver(): void {
    if (stopped || busy) return
    const now = s.now()
    const ready = queue.filter((due) => due.at <= now)
    if (ready.length === 0) return plan()
    if (!s.kit.canNotify()) return wait(POLL_MS)
    busy = true
    s.run(claim(ready))
  }

  /** The server hands each reminder to one request only; what it does not give back was handed over elsewhere. */
  async function claim(ready: Due[]): Promise<void> {
    const ids = ready.map((due) => due.id)
    const answer = await s.call('POST', 'claim', { ids })
    busy = false
    if (stopped) return
    const list = answer.status === 200 ? answer.payload?.['claimed'] : null
    const claimed = Array.isArray(list) ? (list as unknown[]) : null
    // A server that is not there or is busy is tried again; one that says no (the notes are off, the demo) is not.
    if (claimed === null && (answer.status === 0 || answer.status === 429 || answer.status >= 500)) return wait(RETRY_MS)
    queue = queue.filter((due) => !ids.includes(due.id))
    plan()
    if (claimed === null) return
    const late = new Set(ready.filter((due) => due.late).map((due) => due.id))
    let missed = 0
    for (const item of claimed) {
      const row = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {}
      const id = row['id']
      if (typeof id !== 'number') continue
      if (late.has(id)) missed++
      else remind(id, typeof row['title'] === 'string' ? row['title'] : null)
    }
    if (missed > 0) summary(missed)
  }

  function place(card: HTMLElement): boolean {
    const layer = s.kit.layer()
    if (layer === null) return false
    layer.append(card)
    cards.add(card)
    return true
  }

  /** Whether the focus is inside the card now; asked before the card goes, because a removed node leaves no trace of it. */
  const holds = (card: HTMLElement): boolean => card.contains((card.getRootNode() as Document | ShadowRoot).activeElement)

  /** A card that held the focus takes it along, and Escape would reach no one: the focus goes back to the work place. */
  const drop = (card: HTMLElement, held = holds(card)): void => {
    card.remove()
    cards.delete(card)
    if (held) s.kit.refocus()
  }

  const button = (label: string, testId: string, onClick: () => void): HTMLButtonElement => {
    const node = el('button', { type: 'button', class: 'note-btn', 'data-testid': testId }, label)
    node.addEventListener('click', s.kit.safe(onClick))
    return node
  }

  function remind(id: number, title: string | null): void {
    const error = el('p', { class: 'note-error' })
    const card = el(
      'div',
      { class: 'reminder', 'data-testid': 'mascot-reminder', 'data-id': String(id) },
      title !== null && el('div', { class: 'note-muted' }, s.t('reminder.title')),
      el('div', { class: 'reminder-title', 'data-testid': 'mascot-reminder-title' }, title ?? s.t('reminder.title')),
      error,
    )
    const buttons: HTMLButtonElement[] = SNOOZES.map(([kind, key, testId]) =>
      button(s.t(key), testId, () => {
        const held = holds(card)
        for (const node of buttons) node.disabled = true
        const at = snoozeAt(kind, s.now())
        s.run(
          s.call('POST', 'snooze', { id, at }).then((answer) => {
            if (stopped) return
            if (answer.status === 200) {
              drop(card, held)
              set([...queue.filter((due) => due.id !== id), { id, at: Date.parse(at), late: false }])
              return
            }
            for (const node of buttons) node.disabled = false
            error.textContent = answer.status === 429 ? s.t('error.throttle') : s.t('error.save')
          }),
        )
      }),
    )
    card.append(
      el('div', { class: 'note-row' }, ...buttons),
      el(
        'div',
        { class: 'note-row' },
        button(s.t('reminder.open'), 'mascot-reminder-open', () => {
          drop(card)
          openNotes(id)
        }),
        button(s.t('reminder.close'), 'mascot-reminder-close', () => drop(card)),
      ),
    )
    place(card)
  }

  /** Reminders that came due while the panel was shut: one line and no title or text, which are not for a bystander's eyes. */
  function summary(n: number): void {
    const card = el('div', { class: 'reminder', 'data-testid': 'mascot-reminder-summary' }, el('div', { class: 'reminder-title' }, s.t('missed.text', { n })))
    card.append(
      el(
        'div',
        { class: 'note-row' },
        button(s.t('missed.open'), 'mascot-reminder-open', () => {
          drop(card)
          openNotes()
        }),
        button(s.t('missed.close'), 'mascot-reminder-close', () => drop(card)),
      ),
    )
    place(card)
  }

  /** At the start: the times without the texts, and the server's clock for the offset of the browser's. */
  async function sync(): Promise<void> {
    const answer = await s.call('GET', 'due')
    const payload = answer.payload
    if (stopped || answer.status !== 200 || payload === null || !Array.isArray(payload['reminders'])) return
    synced = true
    s.adopt(payload['texts'])
    s.clock(payload['now'])
    const now = s.now()
    const items: Due[] = []
    for (const item of payload['reminders'] as unknown[]) {
      const row = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {}
      const at = typeof row['at'] === 'string' ? Date.parse(row['at']) : NaN
      if (typeof row['id'] === 'number' && !Number.isNaN(at)) items.push({ id: row['id'], at, late: at <= now })
    }
    set(items)
  }

  // A tab that comes back looks again: a sleep of the computer or a hidden tab may have made the timer late.
  const onShow = (): void => {
    if (document.hidden || stopped) return
    if (!synced) s.run(sync())
    else deliver()
  }
  document.addEventListener('visibilitychange', onShow)
  window.addEventListener('focus', onShow)
  s.run(sync())

  return {
    replace(notes) {
      const before = new Map(queue.map((due) => [due.id, due.late]))
      set(
        notes
          .filter((note) => note.remind_at !== null && !note.reminded)
          .map((note) => ({ id: note.id, at: Date.parse(note.remind_at ?? ''), late: before.get(note.id) ?? false }))
          .filter((due) => !Number.isNaN(due.at)),
      )
    },
    stop() {
      stopped = true
      if (timer !== null) clearTimeout(timer)
      timer = null
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', onShow)
      for (const card of cards) card.remove()
      cards.clear()
    },
  }
}
