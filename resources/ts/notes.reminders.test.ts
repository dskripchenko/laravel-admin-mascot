import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start } from './notes/index'
import { fakeKit, FakeServer, iso, MINUTE, pick, pickAll, settle, type, type Kit } from './notes/testkit'
import type { NotesHandle } from './notesKit'

const NOW = Date.parse('2027-01-01T10:00:00Z')
const original = process.env['TZ']

let k: Kit
let handle: NotesHandle
const extra: Array<{ stop(): void }> = []

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  handle?.stop()
  for (const other of extra.splice(0)) other.stop()
  Reflect.deleteProperty(document, 'hidden')
  if (original === undefined) delete process.env['TZ']
  else process.env['TZ'] = original
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function begin(server = new FakeServer()): Promise<Kit> {
  k = fakeKit(server)
  handle = start(k.kit)
  await settle()
  return k
}

const calls = (action: string): number => k.server.calls.filter((call) => call.action === action).length
const cards = (kit: Kit = k): HTMLElement[] => pickAll(kit.layer, 'mascot-reminder')
const summaries = (kit: Kit = k): HTMLElement[] => pickAll(kit.layer, 'mascot-reminder-summary')
const advance = async (ms: number): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms)
}
const hide = (value: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value })
}

describe('a reminder that comes at its time (SCN-151)', () => {
  it('sets no timer while no reminder waits', async () => {
    await begin()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('hands the reminder over, then shows the card with the title and the five buttons, without taking the focus', async () => {
    const server = new FakeServer()
    server.add('Call Ann\nabout the offer', iso(NOW + 5 * MINUTE))
    await begin(server)
    expect(vi.getTimerCount()).toBe(1)
    await advance(5 * MINUTE - 1000)
    expect(calls('claim')).toBe(0)
    expect(cards()).toHaveLength(0)

    await advance(1000)
    expect(k.server.calls.find((call) => call.action === 'claim')?.body).toEqual({ ids: [1] })
    expect(cards()).toHaveLength(1)
    expect(pick(k.layer, 'mascot-reminder-title')?.textContent).toBe('Call Ann')
    expect(cards()[0]?.textContent).toContain('Reminder')
    for (const id of ['snooze-10m', 'snooze-1h', 'snooze-tomorrow']) expect(pick(k.layer, `mascot-reminder-${id}`)).not.toBeNull()
    expect(pick(k.layer, 'mascot-reminder-open')?.textContent).toBe('Open the note')
    expect(pick(k.layer, 'mascot-reminder-close')?.textContent).toBe('Close')
    expect(document.activeElement).toBe(document.body)
    expect(k.layer.textContent).not.toContain('about the offer')
  })

  it('does not come a second time, here or after a new start, and leaves no timer behind', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    await advance(MINUTE)
    pick(k.layer, 'mascot-reminder-close')?.click()
    expect(cards()).toHaveLength(0)
    await advance(24 * 60 * MINUTE)
    expect(calls('claim')).toBe(1)
    expect(vi.getTimerCount()).toBe(0)

    handle.stop()
    const again = await begin(server)
    expect(cards(again)).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows a reminder with no title for a note that cannot be read', async () => {
    const server = new FakeServer()
    server.add(null, iso(NOW + MINUTE))
    await begin(server)
    await advance(MINUTE)
    expect(pick(k.layer, 'mascot-reminder-title')?.textContent).toBe('Reminder')
  })

  it('follows the server\'s clock, not the browser\'s', async () => {
    const server = new FakeServer()
    server.skew = 120_000
    // The server says it is 10:02; the reminder is for 10:05 by the server, so it is three minutes away, not five.
    server.add('Call', iso(NOW + 5 * MINUTE))
    await begin(server)
    await advance(3 * MINUTE - 1000)
    expect(cards()).toHaveLength(0)
    await advance(1000)
    expect(cards()).toHaveLength(1)
  })

  it('never waits longer than a timer can, and looks again when the long wait ends', async () => {
    const server = new FakeServer()
    server.add('Far away', iso(NOW + 40 * 24 * 60 * MINUTE))
    const spy = vi.spyOn(globalThis, 'setTimeout')
    await begin(server)
    const delays = spy.mock.calls.map((call) => Number(call[1]))
    expect(Math.max(...delays)).toBeLessThanOrEqual(2 ** 31 - 1)
    await advance(2 ** 31 - 1)
    expect(calls('claim')).toBe(0)
    expect(vi.getTimerCount()).toBe(1)
    await advance(40 * 24 * 60 * MINUTE - (2 ** 31 - 1))
    expect(cards()).toHaveLength(1)
  })

  it('hands several reminders of the same moment over in one request and shows each', async () => {
    const server = new FakeServer()
    server.add('One', iso(NOW + MINUTE))
    server.add('Two', iso(NOW + MINUTE))
    await begin(server)
    await advance(MINUTE)
    expect(calls('claim')).toBe(1)
    expect(cards().map((card) => card.querySelector('[data-testid="mascot-reminder-title"]')?.textContent)).toEqual(['One', 'Two'])
  })
})

describe('putting a reminder off (SCN-152)', () => {
  async function shown(): Promise<void> {
    const server = new FakeServer()
    server.add('Call', iso(NOW + 5 * MINUTE))
    await begin(server)
    await advance(5 * MINUTE)
  }

  it('sets the time ten minutes on and brings the reminder back then', async () => {
    await shown()
    pick(k.layer, 'mascot-reminder-snooze-10m')?.click()
    await settle()
    expect(k.server.calls.find((call) => call.action === 'snooze')?.body).toEqual({ id: 1, at: iso(NOW + 15 * MINUTE) })
    expect(cards()).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(1)
    await advance(10 * MINUTE)
    expect(cards()).toHaveLength(1)
    expect(calls('claim')).toBe(2)
  })

  it('puts it off for an hour', async () => {
    await shown()
    pick(k.layer, 'mascot-reminder-snooze-1h')?.click()
    await settle()
    expect(k.server.notes[0]?.remind_at).toBe(iso(NOW + 65 * MINUTE))
    expect(k.server.notes[0]?.reminded).toBe(false)
  })

  it.each([
    ['Europe/Moscow', '2027-01-02T06:00:00.000Z'],
    ['America/Los_Angeles', '2027-01-02T17:00:00.000Z'],
  ])('puts it off until tomorrow at nine of the clock of the person, in %s', async (zone, expected) => {
    process.env['TZ'] = zone
    await shown()
    pick(k.layer, 'mascot-reminder-snooze-tomorrow')?.click()
    await settle()
    expect(k.server.notes[0]?.remind_at).toBe(expected)
  })

  it.each([
    [500, 'Could not save the note.'],
    [429, 'Too many requests, try again later.'],
  ])('keeps the card and says so when the server answers %i', async (status, words) => {
    await shown()
    k.server.down = status
    pick(k.layer, 'mascot-reminder-snooze-1h')?.click()
    await settle()
    expect(cards()).toHaveLength(1)
    expect(cards()[0]?.textContent).toContain(words)
    expect((pick(k.layer, 'mascot-reminder-snooze-1h') as HTMLButtonElement).disabled).toBe(false)
  })

  it('opens the note on its form and takes the reminder away', async () => {
    await shown()
    pick(k.layer, 'mascot-reminder-open')?.click()
    await settle()
    expect(cards()).toHaveLength(0)
    expect((pick(k.body(), 'mascot-notes-text') as HTMLTextAreaElement).value).toBe('Call')
  })
})

describe('the focus of a reminder that goes away', () => {
  const shownToo = async (): Promise<void> => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    await advance(MINUTE)
  }

  it.each(['mascot-reminder-snooze-10m', 'mascot-reminder-close', 'mascot-reminder-open'])(
    'goes back to the work place when the person had it on %s (Escape must still be heard)',
    async (id) => {
      await shownToo()
      const target = pick(k.layer, id) as HTMLButtonElement
      target.focus()
      expect(document.activeElement).toBe(target)
      target.click()
      await settle()
      expect(cards()).toHaveLength(0)
      expect(k.refocused).toHaveBeenCalledTimes(1)
    },
  )

  it('is left alone when the person was not in the reminder', async () => {
    await shownToo()
    pick(k.layer, 'mascot-reminder-snooze-10m')?.click()
    await settle()
    expect(cards()).toHaveLength(0)
    expect(k.refocused).not.toHaveBeenCalled()
  })

  it('stays with the reminder when the snooze fails', async () => {
    await shownToo()
    k.server.down = 500
    const target = pick(k.layer, 'mascot-reminder-snooze-1h') as HTMLButtonElement
    target.focus()
    target.click()
    await settle()
    expect(cards()).toHaveLength(1)
    expect(k.refocused).not.toHaveBeenCalled()
  })

  it('goes back too when the line of the missed ones is closed from the keyboard', async () => {
    const server = new FakeServer()
    server.add('Tax return', iso(NOW - MINUTE))
    await begin(server)
    const target = pick(k.layer, 'mascot-reminder-close') as HTMLButtonElement
    target.focus()
    target.click()
    expect(summaries()).toHaveLength(0)
    expect(k.refocused).toHaveBeenCalledTimes(1)
  })
})

describe('the reminders that were missed (SCN-154)', () => {
  it('come as one line, with no title and no text, after one request', async () => {
    const server = new FakeServer()
    server.add('Tax return', iso(NOW - 3 * 60 * MINUTE))
    server.add('Doctor', iso(NOW - 2 * 60 * MINUTE))
    server.add('Passwords', iso(NOW - 60 * MINUTE))
    await begin(server)
    expect(calls('claim')).toBe(1)
    expect(k.server.calls.find((call) => call.action === 'claim')?.body).toEqual({ ids: [1, 2, 3] })
    expect(summaries()).toHaveLength(1)
    expect(summaries()[0]?.textContent).toContain('Reminders missed: 3')
    expect(cards()).toHaveLength(0)
    for (const secret of ['Tax return', 'Doctor', 'Passwords']) expect(k.layer.textContent).not.toContain(secret)
    expect(server.notes.every((note) => note.reminded)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('open the notes with the button, or are closed', async () => {
    const server = new FakeServer()
    server.add('Tax return', iso(NOW - MINUTE))
    await begin(server)
    pick(k.layer, 'mascot-reminder-open')?.click()
    await settle()
    expect(summaries()).toHaveLength(0)
    expect(pick(k.body(), 'mascot-notes-list')).not.toBeNull()

    const other = new FakeServer()
    other.add('Again', iso(NOW - MINUTE))
    handle.stop()
    await begin(other)
    pick(k.layer, 'mascot-reminder-close')?.click()
    expect(summaries()).toHaveLength(0)
  })

  it('are told once with no missed one, and are left alone by the second tab', async () => {
    const server = new FakeServer()
    server.add('One', iso(NOW - MINUTE))
    server.add('Two', iso(NOW - MINUTE))
    const first = await begin(server)
    const second = fakeKit(server)
    extra.push(start(second.kit))
    await settle()
    expect(summaries(first)).toHaveLength(1)
    expect(summaries(second)).toHaveLength(0)
    expect(cards(second)).toHaveLength(0)
  })

  it('leave the cards of the ones that are still to come as they were', async () => {
    const server = new FakeServer()
    server.add('Old', iso(NOW - MINUTE))
    server.add('Soon', iso(NOW + 2 * MINUTE))
    await begin(server)
    expect(summaries()[0]?.textContent).toContain('Reminders missed: 1')
    await advance(2 * MINUTE)
    expect(cards()).toHaveLength(1)
    expect(pick(k.layer, 'mascot-reminder-title')?.textContent).toBe('Soon')
  })

  it('stay a line of their own when the card of the notes tells the times again before the moment is safe', async () => {
    const server = new FakeServer()
    server.add('Old', iso(NOW - MINUTE))
    k = fakeKit(server)
    k.safe.value = false
    handle = start(k.kit)
    await settle()
    handle.open()
    await settle()
    expect(calls('claim')).toBe(0)
    k.safe.value = true
    await advance(3000)
    expect(summaries()).toHaveLength(1)
    expect(cards()).toHaveLength(0)
  })
})

describe('a safe moment (SCN-155)', () => {
  it('waits, one look in three seconds, and neither hands over nor loses the reminder', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    k = fakeKit(server)
    k.safe.value = false
    handle = start(k.kit)
    await settle()
    await advance(MINUTE)
    expect(calls('claim')).toBe(0)
    expect(vi.getTimerCount()).toBe(1)
    await advance(30_000)
    expect(calls('claim')).toBe(0)
    expect(vi.getTimerCount()).toBe(1)
    k.safe.value = true
    await advance(3000)
    expect(calls('claim')).toBe(1)
    expect(cards()).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not wait for the card of the notes: the reminder comes over it', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    handle.open()
    await settle()
    await advance(MINUTE)
    expect(k.body()).not.toBeNull()
    expect(cards()).toHaveLength(1)
  })
})

describe('tabs and sleep (SCN-153)', () => {
  it('hands nothing over from a hidden tab, and does not poll', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    hide(true)
    await advance(MINUTE)
    expect(calls('claim')).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    hide(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await settle()
    expect(calls('claim')).toBe(1)
    expect(cards()).toHaveLength(1)
    expect(summaries()).toHaveLength(0)
  })

  it('stays quiet in the second tab that comes back when the first one has shown the reminder', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    const first = await begin(server)
    const second = fakeKit(server)
    extra.push(start(second.kit))
    await settle()
    await advance(MINUTE)
    expect(cards(first)).toHaveLength(1)
    expect(cards(second)).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows a reminder the sleep of the computer made late as an ordinary one', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    vi.setSystemTime(NOW + 30 * MINUTE)
    window.dispatchEvent(new Event('focus'))
    await settle()
    expect(cards()).toHaveLength(1)
    expect(summaries()).toHaveLength(0)
  })

  it('asks the times again when the first look failed and the tab is seen', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    server.down = 500
    await begin(server)
    expect(vi.getTimerCount()).toBe(0)
    server.down = null
    window.dispatchEvent(new Event('focus'))
    await settle()
    expect(vi.getTimerCount()).toBe(1)
    await advance(MINUTE)
    expect(cards()).toHaveLength(1)
  })

  it('does not hand the same reminder over twice at once', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW - 1000))
    server.add('Later', iso(NOW + 60 * MINUTE))
    k = fakeKit(server)
    let release: () => void = () => undefined
    handle = start(k.kit)
    await settle()
    server.hold = new Promise<void>((resolve) => {
      release = resolve
    })
    server.add('Now', iso(NOW + MINUTE))
    window.dispatchEvent(new Event('focus'))
    window.dispatchEvent(new Event('focus'))
    await settle()
    release()
    await settle()
    expect(calls('claim')).toBeLessThanOrEqual(1)
  })
})

describe('what goes wrong with a hand-over (SCN-163)', () => {
  it('shows nothing and tries again later when the network fails', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    server.down = 0
    await advance(MINUTE)
    expect(cards()).toHaveLength(0)
    expect(server.notes[0]?.reminded).toBe(false)
    server.down = null
    await advance(30_000)
    expect(cards()).toHaveLength(1)
  })

  it('tries again when the tab is seen, before the wait is over', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    server.down = 500
    await advance(MINUTE)
    server.down = null
    window.dispatchEvent(new Event('focus'))
    await settle()
    expect(cards()).toHaveLength(1)
  })

  it('tries again when the server is busy', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    server.down = 429
    await advance(MINUTE)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('does not try again when the server says no (the notes are off)', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    server.down = 404
    await advance(MINUTE)
    await advance(10 * MINUTE)
    expect(calls('claim')).toBe(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not end the mascot when there is no layer to draw in', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    k.noLayer()
    await advance(MINUTE)
    expect(k.crashes).toEqual([])
  })

  it('ignores answers that are not what the API gives', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    await begin(server)
    const handleCall = server.handle.bind(server)
    server.handle = async (method, action, body) =>
      action === 'claim' ? { status: 200, payload: { claimed: [null, 'x', { id: 'a' }, { id: 1, title: 7 }] } } : handleCall(method, action, body)
    await advance(MINUTE)
    expect(cards()).toHaveLength(1)
    expect(pick(k.layer, 'mascot-reminder-title')?.textContent).toBe('Reminder')
    expect(k.crashes).toEqual([])
  })
})

describe('the card tells the times (NTE-05)', () => {
  it('sets the timer for a reminder written in the card, and takes it away with the note', async () => {
    await begin()
    handle.open()
    await settle()
    pick(k.body(), 'mascot-notes-new')?.click()
    type(pick(k.body(), 'mascot-notes-text') as HTMLTextAreaElement, 'Stand up')
    const when = new Date(NOW + 10 * MINUTE)
    const pad = (n: number): string => String(n).padStart(2, '0')
    type(
      pick(k.body(), 'mascot-notes-remind') as HTMLInputElement,
      `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`,
    )
    pick(k.body(), 'mascot-notes-save')?.click()
    await settle()
    expect(vi.getTimerCount()).toBe(1)
    await advance(10 * MINUTE)
    expect(pick(k.layer, 'mascot-reminder-title')?.textContent).toBe('Stand up')
    pick(k.layer, 'mascot-reminder-close')?.click()

    pick(k.body(), 'mascot-notes-item')?.click()
    pick(k.body(), 'mascot-notes-remind-clear')?.click()
    pick(k.body(), 'mascot-notes-save')?.click()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('drops the timer of a note that is deleted', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + 10 * MINUTE))
    await begin(server)
    expect(vi.getTimerCount()).toBe(1)
    handle.open()
    await settle()
    pick(k.body(), 'mascot-notes-item')?.click()
    pick(k.body(), 'mascot-notes-delete')?.click()
    pick(k.body(), 'mascot-notes-delete')?.click()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('stopping', () => {
  it('takes the timer, the listeners and the cards away', async () => {
    const server = new FakeServer()
    server.add('Now', iso(NOW + MINUTE))
    server.add('Later', iso(NOW + 5 * MINUTE))
    await begin(server)
    await advance(MINUTE)
    expect(cards()).toHaveLength(1)
    handle.stop()
    expect(cards()).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
    const before = k.server.calls.length
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    await advance(10 * MINUTE)
    expect(k.server.calls.length).toBe(before)
  })

  it('ends a start that is still waiting for the times', async () => {
    const server = new FakeServer()
    server.add('Call', iso(NOW + MINUTE))
    let release: () => void = () => undefined
    server.hold = new Promise<void>((resolve) => {
      release = resolve
    })
    k = fakeKit(server)
    handle = start(k.kit)
    handle.stop()
    release()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })
})
