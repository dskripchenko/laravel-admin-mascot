import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start } from './notes/index'
import type { NotesHandle } from './notesKit'
import { fakeKit, FakeServer, iso, MINUTE, pick, pickAll, settle, type, type Kit } from './notes/testkit'

const NOW = Date.parse('2027-01-01T10:00:00Z')

let k: Kit
let handle: NotesHandle

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  handle?.stop()
  document.body.replaceChildren()
  vi.useRealTimers()
})

/** A person with these notes (the first is the oldest) and the card open on the list. */
async function opened(texts: Array<string | null> = [], id?: number): Promise<HTMLElement> {
  const server = new FakeServer()
  for (const text of texts) server.add(text)
  k = fakeKit(server)
  handle = start(k.kit)
  handle.open(id)
  await settle()
  return k.body() as HTMLElement
}

const actions = (name: string): string[] => k.server.calls.filter((call) => call.action === name).map((call) => call.method)
const titles = (body: HTMLElement): string[] => pickAll(body, 'mascot-notes-item').map((node) => node.querySelector('.note-title')?.textContent ?? '')
const click = (node: HTMLElement | null): void => node?.click()

describe('the list', () => {
  it('shows the notes, the newest change first, with the words the server sent', async () => {
    const body = await opened(['First\nmore', 'Second', 'Third'])
    expect(titles(body)).toEqual(['Third', 'Second', 'First'])
    expect(pick(body, 'mascot-notes-list')?.getAttribute('aria-label')).toBe('Your notes')
    expect(body.textContent).toContain('3 of 20 notes')
    expect(pick(body, 'mascot-notes-footer')?.textContent).toBe('Reminders work while the panel is open.')
  })

  it('says so when there are no notes, and has no filter then', async () => {
    const body = await opened([])
    expect(pick(body, 'mascot-notes-empty')?.textContent).toBe('No notes yet')
    expect(pick(body, 'mascot-notes-empty')?.hidden).toBe(false)
    expect(pick(body, 'mascot-notes-list')?.hidden).toBe(true)
    expect(pick(body, 'mascot-notes-filter')?.hidden).toBe(true)
  })

  it('shows when a reminder is due, and says the time has passed for one that is over', async () => {
    const server = new FakeServer()
    server.add('Later', iso(NOW + 8 * 60 * MINUTE))
    server.add('Done', iso(NOW - MINUTE), true)
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open()
    await settle()
    const metas = pickAll(k.body(), 'mascot-notes-item').map((node) => node.querySelectorAll('.note-muted')[0]?.textContent ?? '')
    expect(metas[0]).toBe('The time has passed')
    expect(metas[1]).toMatch(/^Reminder: .+/)
  })

  it('disables "New note" at the limit', async () => {
    const body = await opened(Array.from({ length: 20 }, (_, n) => `Note ${n}`))
    expect((pick(body, 'mascot-notes-new') as HTMLButtonElement).disabled).toBe(true)
  })

  it.each([500, 429, 0, 404])('tells that the notes could not be loaded (%i), in the words of the runtime, as no words have come yet', async (status) => {
    const server = new FakeServer()
    server.down = status
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open()
    await settle()
    expect(pick(k.body(), 'mascot-notes-error')?.textContent).toBe('Notes are not available now.')
    expect(pick(k.body(), 'mascot-notes-error')?.getAttribute('role')).toBe('alert')
  })

  it('tells a throttled load in the words of the server once they are known', async () => {
    const body = await opened(['One'])
    k.server.down = 429
    handle.open()
    await settle()
    expect(body.isConnected).toBe(false)
    expect(pick(k.body(), 'mascot-notes-error')?.textContent).toBe('Too many requests, try again later.')
  })

  it('drops an answer that arrives after the card was closed', async () => {
    const server = new FakeServer()
    server.add('Secret')
    let release: () => void = () => undefined
    server.hold = new Promise<void>((resolve) => {
      release = resolve
    })
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open()
    await settle()
    k.kit.closeCard()
    release()
    await settle()
    expect(k.body()).toBeNull()
    expect(document.body.textContent).not.toContain('Secret')
  })
})

describe('the filter (NTE-13)', () => {
  it('works on the title and the text, without a request', async () => {
    const body = await opened(['Pay the tax\nbefore the end of the month', 'Call Ann', 'Buy water\nthe tax office is far'])
    const before = k.server.calls.length
    const filter = pick(body, 'mascot-notes-filter') as HTMLInputElement
    type(filter, 'TAX')
    expect(titles(body)).toEqual(['Buy water', 'Pay the tax'])
    type(filter, 'ann')
    expect(titles(body)).toEqual(['Call Ann'])
    expect(k.server.calls.length).toBe(before)
  })

  it('says nothing was found, and brings the list back when the field is emptied', async () => {
    const body = await opened(['One', 'Two'])
    const filter = pick(body, 'mascot-notes-filter') as HTMLInputElement
    type(filter, 'zzz')
    expect(pick(body, 'mascot-notes-empty')?.textContent).toBe('Nothing found')
    expect(pick(body, 'mascot-notes-list')?.hidden).toBe(true)
    type(filter, '')
    expect(titles(body)).toEqual(['Two', 'One'])
    expect(pick(body, 'mascot-notes-empty')?.hidden).toBe(true)
  })
})

describe('a new note', () => {
  it('is saved from the form, the first line being the title, and the list shows it', async () => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    const text = pick(body, 'mascot-notes-text') as HTMLTextAreaElement
    expect(document.activeElement).toBe(text)
    type(text, 'Buy water\nthe big bottles')
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect(k.server.calls.filter((c) => c.action === 'store')[0]?.body).toEqual({ text: 'Buy water\nthe big bottles', remind_at: null })
    expect(titles(body)).toEqual(['Buy water'])
  })

  it('counts the characters as the server does and does not announce each key', async () => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    const text = pick(body, 'mascot-notes-text') as HTMLTextAreaElement
    const counter = pick(body, 'mascot-notes-count') as HTMLElement
    expect(counter.textContent).toBe('0 of 300 characters')
    type(text, '  😀😀😀  ')
    expect(counter.textContent).toBe('3 of 300 characters')
    type(text, 'x'.repeat(301))
    expect(counter.hasAttribute('data-over')).toBe(true)
    expect(counter.getAttribute('aria-live')).toBeNull()
    expect(counter.closest('[role="alert"], [aria-live]')).toBeNull()
    expect(text.getAttribute('aria-describedby')).toBe('note-hint note-count')
    expect(pick(body, 'mascot-notes-privacy')?.id).toBe('note-hint')
  })

  it('sends the reminder time as the moment in UTC', async () => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    type(pick(body, 'mascot-notes-text') as HTMLTextAreaElement, 'Call')
    const when = new Date(NOW + 2 * 60 * MINUTE)
    const field = pick(body, 'mascot-notes-remind') as HTMLInputElement
    const local = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}-${String(when.getDate()).padStart(2, '0')}T${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`
    type(field, local)
    click(pick(body, 'mascot-notes-save'))
    await settle()
    const sent = k.server.calls.find((c) => c.action === 'store')?.body as { remind_at: string }
    expect(sent.remind_at).toBe(iso(new Date(local).getTime()))
    expect(sent.remind_at.endsWith('Z')).toBe(true)
  })

  it('takes the reminder away with its button', async () => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    type(pick(body, 'mascot-notes-text') as HTMLTextAreaElement, 'Call')
    const field = pick(body, 'mascot-notes-remind') as HTMLInputElement
    type(field, '2027-01-01T18:30')
    click(pick(body, 'mascot-notes-remind-clear'))
    expect(field.value).toBe('')
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect((k.server.calls.find((c) => c.action === 'store')?.body as { remind_at: unknown }).remind_at).toBeNull()
  })

  it('cancels back to the list', async () => {
    const body = await opened(['One'])
    click(pick(body, 'mascot-notes-new'))
    click(pick(body, 'mascot-notes-cancel'))
    expect(titles(body)).toEqual(['One'])
    expect(actions('store')).toEqual([])
  })
})

describe('what the server refuses (NTE-12)', () => {
  it('says why in the words the server sent and keeps the text, the button still working', async () => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    const text = pick(body, 'mascot-notes-text') as HTMLTextAreaElement
    type(text, '   ')
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect(pick(body, 'mascot-notes-error')?.textContent).toBe('The first line of the note is its title and cannot be empty.')
    expect(pick(body, 'mascot-notes-error')?.getAttribute('role')).toBe('alert')
    expect(text.value).toBe('   ')
    expect((pick(body, 'mascot-notes-save') as HTMLButtonElement).disabled).toBe(false)
    type(text, 'Fixed')
    expect(pick(body, 'mascot-notes-error')?.textContent).toBe('')
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect(titles(body)).toEqual(['Fixed'])
  })

  it.each([
    [429, 'Too many requests, try again later.'],
    [500, 'Could not save the note.'],
    [0, 'Could not save the note.'],
  ])('answers %i in its own words and keeps the text', async (status, words) => {
    const body = await opened([])
    click(pick(body, 'mascot-notes-new'))
    const text = pick(body, 'mascot-notes-text') as HTMLTextAreaElement
    type(text, 'Keep me')
    k.server.down = status
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect(pick(body, 'mascot-notes-error')?.textContent).toBe(words)
    expect(text.value).toBe('Keep me')
    expect((pick(body, 'mascot-notes-save') as HTMLButtonElement).disabled).toBe(false)
  })

  it('turns the write buttons off when the demo takes no writes (NTE-11)', async () => {
    const body = await opened(['One'])
    k.server.handle = async () => ({ status: 403, payload: { errorKey: 'demo_readonly', message: 'Demo mode: this action is disabled.' } })
    click(pick(body, 'mascot-notes-new'))
    type(pick(body, 'mascot-notes-text') as HTMLTextAreaElement, 'Try')
    click(pick(body, 'mascot-notes-save'))
    await settle()
    expect(pick(body, 'mascot-notes-error')?.textContent).toBe('Demo mode: this action is disabled.')
    expect((pick(body, 'mascot-notes-save') as HTMLButtonElement).disabled).toBe(true)
    click(pick(body, 'mascot-notes-cancel'))
    expect((pick(body, 'mascot-notes-new') as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('an existing note', () => {
  it('opens on the form with its text and time, and a change goes to the server by its identifier', async () => {
    const server = new FakeServer()
    const note = server.add('Old title\nbody')
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open()
    await settle()
    click(pick(k.body(), 'mascot-notes-item'))
    const text = pick(k.body(), 'mascot-notes-text') as HTMLTextAreaElement
    expect(text.value).toBe('Old title\nbody')
    type(text, 'New title\nbody')
    click(pick(k.body(), 'mascot-notes-save'))
    await settle()
    expect(k.server.calls.find((c) => c.action === 'update')?.body).toEqual({ text: 'New title\nbody', id: note.id })
    expect(titles(k.body() as HTMLElement)).toEqual(['New title'])
  })

  it('leaves the reminder alone when the time field was not touched, and moves it when it was', async () => {
    const server = new FakeServer()
    const at = iso(NOW + 5 * 60 * MINUTE + 30_000)
    server.add('Call', at)
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open()
    await settle()
    click(pick(k.body(), 'mascot-notes-item'))
    click(pick(k.body(), 'mascot-notes-save'))
    await settle()
    expect(k.server.calls.find((c) => c.action === 'update')?.body).not.toHaveProperty('remind_at')
    expect(server.notes[0]?.remind_at).toBe(at)

    click(pick(k.body(), 'mascot-notes-item'))
    click(pick(k.body(), 'mascot-notes-remind-clear'))
    click(pick(k.body(), 'mascot-notes-save'))
    await settle()
    const sent = k.server.calls.filter((c) => c.action === 'update')[1]?.body as { remind_at: unknown }
    expect(sent.remind_at).toBeNull()
    expect(server.notes[0]?.remind_at).toBeNull()
  })

  it('opens straight on the note an identifier names, and on the list when there is no such note', async () => {
    const server = new FakeServer()
    const note = server.add('Named')
    k = fakeKit(server)
    handle = start(k.kit)
    handle.open(note.id)
    await settle()
    expect((pick(k.body(), 'mascot-notes-text') as HTMLTextAreaElement).value).toBe('Named')
    handle.open(999)
    await settle()
    expect(pick(k.body(), 'mascot-notes-list')).not.toBeNull()
  })

  it('deletes only after the second press, the first one asking', async () => {
    const body = await opened(['Keep', 'Drop'])
    click(pick(body, 'mascot-notes-item'))
    click(pick(body, 'mascot-notes-delete'))
    expect(pick(body, 'mascot-notes-error')?.textContent).toBe('Delete this note?')
    expect(actions('destroy')).toEqual([])
    click(pick(body, 'mascot-notes-delete'))
    await settle()
    expect(actions('destroy')).toEqual(['DELETE'])
    expect(titles(body)).toEqual(['Keep'])
  })

  it('counts a note that is gone already as deleted', async () => {
    const body = await opened(['One'])
    click(pick(body, 'mascot-notes-item'))
    k.server.notes = []
    click(pick(body, 'mascot-notes-delete'))
    click(pick(body, 'mascot-notes-delete'))
    await settle()
    expect(titles(body)).toEqual([])
  })

  it('shows a note whose text cannot be read with the way to delete it and nothing to edit', async () => {
    const body = await opened([null, 'Fine'])
    expect(pickAll(body, 'mascot-notes-item')[1]?.textContent).toContain('This note cannot be read.')
    click(pickAll(body, 'mascot-notes-item')[1] ?? null)
    expect(pick(body, 'mascot-notes-text')).toBeNull()
    expect(pick(body, 'mascot-notes-save')).toBeNull()
    expect(body.textContent).toContain('This note cannot be read.')
    click(pick(body, 'mascot-notes-delete'))
    click(pick(body, 'mascot-notes-delete'))
    await settle()
    expect(titles(body)).toEqual(['Fine'])
  })
})

describe('closing', () => {
  it('forgets the notes with the card', async () => {
    const body = await opened(['Secret title'])
    k.kit.closeCard()
    expect(k.closed).toHaveBeenCalledTimes(1)
    expect(body.isConnected).toBe(false)
    handle.open()
    await settle()
    expect(titles(k.body() as HTMLElement)).toEqual(['Secret title'])
    expect(k.server.calls.filter((c) => c.action === 'index')).toHaveLength(2)
  })

  it('takes its card away on stop', async () => {
    await opened(['One'])
    handle.stop()
    expect(k.body()).toBeNull()
  })

  it('has no card to fill when the runtime gives none', async () => {
    const server = new FakeServer()
    k = fakeKit(server)
    k.kit.card = () => null
    handle = start(k.kit)
    handle.open()
    await settle()
    expect(server.calls.filter((c) => c.action === 'index')).toHaveLength(0)
  })

  it('adds its styles once, at the start', async () => {
    await opened([])
    expect(k.css).toHaveLength(1)
    expect(k.css[0]).toContain('.reminders')
  })
})
