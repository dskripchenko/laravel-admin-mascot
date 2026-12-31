import type { NoteRow, NotesAnswer } from '../notesKit'
import { el } from './dom'
import type { Shared } from './shared'
import { fromInput, showTime, toInput } from './time'

export interface Card {
  /** Opens the card; with an identifier, on the form of that note when the person has it. */
  open(id?: number): void
  stop(): void
}

const str = (value: unknown): string | null => (typeof value === 'string' ? value : null)
const count = (value: unknown, fallback: number): number => (typeof value === 'number' && value > 0 ? value : fallback)
const chars = (text: string): number => [...text].length

function toRow(value: unknown): NoteRow | null {
  if (typeof value !== 'object' || value === null) return null
  const row = value as Record<string, unknown>
  if (typeof row['id'] !== 'number') return null
  return {
    id: row['id'],
    title: str(row['title']),
    text: str(row['text']),
    remind_at: str(row['remind_at']),
    reminded: row['reminded'] === true,
    unreadable: row['unreadable'] === true,
  }
}

/**
 * The card of the notes: the list with its filter, and the form of a note. The text of the notes is kept here while the
 * card is open and is dropped with it (SAF-13); nothing is stored in the browser.
 */
export function createCard(s: Shared, changed: (notes: NoteRow[]) => void): Card {
  let body: HTMLElement | null = null
  let notes: NoteRow[] = []
  let limits = { limit: 20, textMax: 300 }
  let filter = ''
  /** The demo takes no writes: learned from the first refusal. */
  let readonly = false
  /** Counts the loads, so that an answer that comes after the card was closed is dropped. */
  let token = 0
  let writes: HTMLButtonElement[] = []

  const button = (label: string, testId: string, primary = false): HTMLButtonElement => {
    const node = el('button', { type: 'button', class: 'note-btn', 'data-testid': testId }, label)
    if (primary) node.setAttribute('data-primary', '')
    return node
  }
  const write = (node: HTMLButtonElement): HTMLButtonElement => {
    node.disabled = readonly
    writes.push(node)
    return node
  }
  const alert = (text = ''): HTMLElement => el('p', { class: 'note-error', role: 'alert', 'data-testid': 'mascot-notes-error' }, text)

  /** What to tell the person about an answer that is not a success; learns the demo's refusal on the way. */
  function explain(answer: NotesAnswer): string {
    const payload = answer.payload
    const message = typeof payload?.['message'] === 'string' ? payload['message'] : ''
    if (answer.status === 429) return s.t('error.throttle')
    if (answer.status === 403 && payload?.['errorKey'] === 'demo_readonly') {
      readonly = true
      for (const node of writes) node.disabled = true
      return message || s.t('error.save')
    }
    return answer.status === 422 && message !== '' ? message : s.t('error.save')
  }

  function remindLine(note: NoteRow): string {
    if (note.remind_at === null) return ''
    const at = Date.parse(note.remind_at)
    return note.reminded || at <= s.now() ? s.t('time_passed') : s.t('remind_at', { time: showTime(at, s.kit.locale()) })
  }

  function showList(focus = false): void {
    if (body === null) return
    writes = []
    const field = el('input', {
      type: 'search',
      class: 'note-input',
      'data-testid': 'mascot-notes-filter',
      'aria-label': s.t('filter'),
      placeholder: s.t('filter'),
    })
    field.value = filter
    field.hidden = notes.length === 0
    const list = el('ul', { class: 'notes', 'aria-label': s.t('list'), 'data-testid': 'mascot-notes-list' })
    const empty = el('p', { class: 'note-muted', 'data-testid': 'mascot-notes-empty' })
    const fill = (): void => {
      const wanted = filter.trim().toLowerCase()
      const shown = notes.filter((note) => wanted === '' || `${note.title ?? ''}\n${note.text ?? ''}`.toLowerCase().includes(wanted))
      list.replaceChildren(
        ...shown.map((note) => {
          const open = el(
            'button',
            { type: 'button', class: 'note', 'data-testid': 'mascot-notes-item', 'data-id': String(note.id) },
            el('span', { class: 'note-title' }, note.unreadable ? s.t('unreadable') : (note.title ?? '')),
            el('span', { class: 'note-muted' }, note.unreadable ? '' : remindLine(note)),
          )
          open.addEventListener('click', s.kit.safe(() => showForm(note)))
          return el('li', {}, open)
        }),
      )
      list.hidden = shown.length === 0
      empty.hidden = shown.length > 0
      empty.textContent = notes.length === 0 ? s.t('empty') : s.t('nothing_found')
    }
    // The filter works on what the card holds: nothing is asked of the server while the person types.
    field.addEventListener('input', s.kit.safe(() => {
      filter = field.value
      fill()
    }))
    const add = write(button(s.t('new'), 'mascot-notes-new', true))
    if (notes.length >= limits.limit) add.disabled = true
    add.addEventListener('click', s.kit.safe(() => showForm(null)))
    body.replaceChildren(
      field,
      list,
      empty,
      el('div', { class: 'note-row' }, add, el('span', { class: 'note-muted' }, s.t('count', { n: notes.length, max: limits.limit }))),
      el('p', { class: 'note-muted', 'data-testid': 'mascot-notes-footer' }, s.t('footer')),
    )
    fill()
    if (focus) add.focus()
  }

  function showForm(note: NoteRow | null): void {
    if (body === null) return
    writes = []
    const place = body
    const error = alert()
    const unreadable = note?.unreadable === true
    const nodes: Node[] = []
    let area: HTMLTextAreaElement | null = null
    let at: HTMLInputElement | null = null
    let initial = ''

    if (unreadable) {
      nodes.push(el('p', { class: 'note-muted' }, s.t('unreadable')))
    } else {
      const textarea = el('textarea', { class: 'note-input', rows: '5', 'aria-describedby': 'note-hint note-count', 'data-testid': 'mascot-notes-text' })
      textarea.value = note?.text ?? ''
      const counter = el('p', { id: 'note-count', class: 'note-muted', 'data-testid': 'mascot-notes-count' })
      // Counted like the server counts: characters, not code units, and the ends trimmed. The server has the last word.
      const refresh = (): void => {
        const n = chars(textarea.value.trim())
        counter.textContent = s.t('counter', { n, max: limits.textMax })
        counter.toggleAttribute('data-over', n > limits.textMax)
      }
      textarea.addEventListener('input', s.kit.safe(() => {
        refresh()
        error.textContent = ''
      }))
      refresh()

      const remind = el('input', { type: 'datetime-local', class: 'note-input', 'data-testid': 'mascot-notes-remind' })
      remind.value = note !== null && note.remind_at !== null ? toInput(Date.parse(note.remind_at)) : ''
      initial = remind.value
      const clear = button(s.t('remind_clear'), 'mascot-notes-remind-clear')
      clear.addEventListener('click', s.kit.safe(() => {
        remind.value = ''
        remind.focus()
      }))
      area = textarea
      at = remind
      nodes.push(
        el('label', { class: 'note-field' }, s.t('text'), textarea),
        el('p', { id: 'note-hint', class: 'note-muted', 'data-testid': 'mascot-notes-privacy' }, s.t('text_hint')),
        counter,
        el('label', { class: 'note-field' }, s.t('remind'), remind),
        el('div', { class: 'note-row' }, clear),
      )
    }

    const save = unreadable ? null : write(button(s.t('save'), 'mascot-notes-save', true))
    const cancel = button(s.t('cancel'), 'mascot-notes-cancel')
    const remove = note === null ? null : write(button(s.t('delete'), 'mascot-notes-delete'))
    const lock = (on: boolean): void => {
      for (const node of writes) node.disabled = on || readonly
    }
    const done = (): boolean => body !== place

    save?.addEventListener('click', s.kit.safe(() => {
      if (area === null || at === null) return
      const payload: Record<string, unknown> = { text: area.value }
      // The time goes along when it is new or changed: a field the person did not touch must not move a reminder.
      if (note === null) payload['remind_at'] = fromInput(at.value)
      else {
        payload['id'] = note.id
        if (at.value !== initial) payload['remind_at'] = fromInput(at.value)
      }
      lock(true)
      s.run(
        s.call(note === null ? 'POST' : 'PUT', note === null ? 'store' : 'update', payload).then((answer) => {
          if (done()) return
          const saved = answer.status === 200 ? toRow(answer.payload?.['note']) : null
          if (saved === null) {
            lock(false)
            error.textContent = explain(answer)
            return
          }
          notes = [saved, ...notes.filter((other) => other.id !== saved.id)]
          changed(notes)
          showList(true)
        }),
      )
    }))

    let confirming = false
    if (remove !== null && note !== null) {
      const id = note.id
      remove.addEventListener('click', s.kit.safe(() => {
        if (!confirming) {
          confirming = true
          remove.setAttribute('data-confirm', '')
          error.textContent = s.t('delete_confirm')
          return
        }
        lock(true)
        s.run(
          s.call('DELETE', 'destroy', { id }).then((answer) => {
            if (done()) return
            // A note that is gone already is the same as one just deleted.
            if (answer.status !== 200 && answer.status !== 404) {
              lock(false)
              error.textContent = explain(answer)
              return
            }
            notes = notes.filter((other) => other.id !== id)
            changed(notes)
            showList(true)
          }),
        )
      }))
    }
    cancel.addEventListener('click', s.kit.safe(() => showList(true)))

    place.replaceChildren(...nodes, error, el('div', { class: 'note-row' }, ...[save, cancel, remove].filter((node) => node !== null)))
    ;(area ?? cancel).focus()
  }

  async function load(mine: number, id: number | undefined): Promise<void> {
    const answer = await s.call('GET', 'index')
    if (mine !== token || body === null) return
    const payload = answer.payload
    if (answer.status !== 200 || payload === null) {
      body.replaceChildren(alert(answer.status === 429 ? s.t('error.throttle') : s.t('error.load')))
      return
    }
    s.adopt(payload['texts'])
    limits = { limit: count(payload['limit'], 20), textMax: count(payload['text_max'], 300) }
    notes = Array.isArray(payload['notes']) ? payload['notes'].map(toRow).filter((row): row is NoteRow => row !== null) : []
    changed(notes)
    const wanted = id === undefined ? undefined : notes.find((note) => note.id === id)
    if (wanted === undefined) showList()
    else showForm(wanted)
  }

  return {
    open(id) {
      const place = s.kit.card({
        title: s.kit.labels.title,
        closeLabel: s.kit.labels.close,
        onClose: () => {
          if (body !== place) return
          body = null
          notes = []
          filter = ''
          token++
        },
      })
      body = place
      if (place === null) return
      const mine = ++token
      place.append(el('p', { class: 'note-muted' }, '…'))
      s.run(load(mine, id))
    },
    stop() {
      token++
      if (body !== null) s.kit.closeCard()
      body = null
    },
  }
}
