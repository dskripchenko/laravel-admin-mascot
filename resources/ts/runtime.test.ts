import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start, type RuntimeHandle, type RuntimeHost } from './runtime'
import { loadPrefs } from './storage'
import { stand, type Stand } from './testkit'

const docs = { id: 'docs', label: { en: 'Documentation' }, kind: 'link', url: '/docs' }
const report = { id: 'report', label: { en: 'Report' }, kind: 'event' }
const other = { id: 'other', label: { en: 'Other' }, kind: 'event' }

const API = '/api/admin/mascot_prefs'

/** What the PHP side sends a signed-in person; the hint is marked seen so it stays out of the way. */
function config(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: true,
    show_on_login: false,
    quiet: false,
    quiet_forced: false,
    paused: false,
    hidden_until: null,
    corner: 'bottom-right',
    size: 'm',
    disabled_reactions: [],
    seen: ['search'],
    locked: false,
    thresholds: { thinking_ms: 1200, long_wait_ms: 8000, sleep_ms: 300000 },
    api: API,
    screen: 'mascot',
    phrases: { en: {}, ru: { welcome: 'Привет, :name' } },
    menu: { items: [], dropped: 0 },
    ...over,
  }
}

interface Calls {
  method: string
  body: unknown
}

/** A server that answers as the panel's API does: it keeps what it was sent. */
function serverFetch(initial: Record<string, unknown> = {}): { calls: Calls[]; fn: ReturnType<typeof vi.fn> } {
  const held: Record<string, unknown> = { enabled: true, quiet: false, paused: false, seen: ['search'], ...initial }
  const calls: Calls[] = []
  const fn = vi.fn(async (_url: string, init: RequestInit) => {
    const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : null
    calls.push({ method: String(init.method), body })
    if (typeof body === 'object' && body !== null) Object.assign(held, body)
    return new Response(JSON.stringify({ success: true, payload: { prefs: { ...held } } }), { status: 200 })
  })
  vi.stubGlobal('fetch', fn)
  return { calls, fn }
}

function host() {
  return { crashed: vi.fn<() => void>() }
}

let handle: RuntimeHandle | null = null

function run(s: Stand, raw: unknown, h: RuntimeHost = host()): RuntimeHandle {
  handle = start(s.ctx, raw, h)
  return handle
}

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement => shadow().querySelector(`[data-testid="${id}"]`) as HTMLElement
const visibleItems = (): string[] =>
  Array.from(shadow().querySelectorAll<HTMLElement>('.menu > *'))
    .filter((node) => !node.hidden)
    .map((node) => node.getAttribute('data-testid') ?? '')
const projectItems = (): string[] =>
  Array.from(shadow().querySelectorAll('[data-testid^="mascot-menu-item-"]')).map((node) =>
    (node.getAttribute('data-testid') ?? '').replace('mascot-menu-item-', ''),
  )
const bubble = (): { shown: boolean; text: string } => {
  const node = byId('mascot-bubble')
  return { shown: node.hasAttribute('data-visible'), text: node.textContent ?? '' }
}
const openMenu = (): void => byId('mascot-menu-button').click()

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  // No test may reach a real network; the ones that care about the server install their own.
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })))
  // A person welcomed a minute ago is not welcomed again, so the tests that do not care about it stay quiet.
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
})

afterEach(() => {
  handle?.stop()
  handle = null
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the character', () => {
  it('is drawn in the corner and the size the config names', () => {
    run(stand(config({ corner: 'top-left', size: 'l' }), true), config({ corner: 'top-left', size: 'l' }))
    expect(element()?.getAttribute('data-corner')).toBe('top-left')
    expect(element()?.getAttribute('data-size')).toBe('l')
  })

  it('is not shown on the login page unless the panel says so', () => {
    run(stand(config(), false), config())
    expect(element()?.hidden).toBe(true)
  })

  it('is shown on the login page when the panel says so', () => {
    const raw = config({ show_on_login: true })
    run(stand(raw, false), raw)
    expect(element()?.hidden).toBe(false)
  })

  it('shows the way back, not the character, to a person who hid it in this browser', () => {
    localStorage.setItem('admin-mascot:prefs:v1', JSON.stringify({ quiet: null, paused: null, hidden: true, seen: [] }))
    run(stand(config(), true), config())
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(byId('mascot-restore').hidden).toBe(false)
    expect(byId('mascot-menu-button').hidden).toBe(true)
  })

  it('follows the page: hidden when the person lands on the login form, shown again after', () => {
    const s = stand(config(), true)
    run(s, config())
    expect(element()?.hidden).toBe(false)
    s.ctx.page = 'login'
    s.emit('page:enter', { kind: 'login' })
    expect(element()?.hidden).toBe(true)
  })
})

describe('the project items of the menu', () => {
  it('shows what the first config holds for a person who is signed in', () => {
    const raw = config({ menu: { items: [docs, report], dropped: 0 } })
    run(stand(raw, true), raw)
    expect(projectItems()).toEqual(['docs', 'report'])
  })

  it('shows none to a guest even when the config holds some', () => {
    const raw = config({ menu: { items: [docs], dropped: 0 }, api: null })
    run(stand(raw, false), raw)
    expect(projectItems()).toEqual([])
  })

  it('takes the items of a config that arrives after a sign-in without a reload', () => {
    const s = stand(config({ api: null }), false)
    const h = run(s, config({ api: null }))
    expect(projectItems()).toEqual([])

    s.signIn(config({ menu: { items: [docs, report], dropped: 0 } }))
    h.apply(s.ctx.config)

    expect(projectItems()).toEqual(['docs', 'report'])
  })

  it('takes the items back on a sign-out and does not show them to the next person before the new config', () => {
    const raw = config({ menu: { items: [docs], dropped: 0 } })
    const s = stand(raw, true)
    const h = run(s, raw)

    s.signOut()
    expect(projectItems()).toEqual([])

    s.emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    expect(projectItems()).toEqual([])

    h.apply(config({ menu: { items: [other], dropped: 0 } }))
    expect(projectItems()).toEqual(['other'])
  })

  it('replaces the items when the config is read again for the same person', () => {
    const raw = config({ menu: { items: [docs], dropped: 0 } })
    const h = run(stand(raw, true), raw)
    h.apply(config({ menu: { items: [report, other], dropped: 0 } }))
    expect(projectItems()).toEqual(['report', 'other'])
  })

  it('shows nothing from a config that arrives while nobody is signed in', () => {
    const s = stand(config({ api: null }), false)
    const h = run(s, config({ api: null }))
    h.apply(config({ menu: { items: [docs], dropped: 0 }, api: null }))
    expect(projectItems()).toEqual([])
  })

  it('warns once per config that held items back', () => {
    const raw = config({ menu: { items: [docs], dropped: 2 } })
    const s = stand(raw, true)
    const h = run(s, raw)
    expect(s.warn).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('2 project menu item(s)'))

    h.apply(config({ menu: { items: [docs], dropped: 0 } }))
    expect(s.warn).toHaveBeenCalledTimes(1)

    h.apply(config({ menu: { items: [docs], dropped: 3 } }))
    expect(s.warn).toHaveBeenCalledTimes(2)
    expect(s.warn).toHaveBeenLastCalledWith(expect.stringContaining('3 project menu item(s)'))
  })

  it('sends only the id when an event item is chosen', () => {
    const raw = config({ menu: { items: [report], dropped: 0 } })
    run(stand(raw, true), raw)
    const heard = vi.fn()
    window.addEventListener('admin-mascot:select', heard)

    openMenu()
    byId('mascot-menu-item-report').click()
    window.removeEventListener('admin-mascot:select', heard)

    expect(heard).toHaveBeenCalledTimes(1)
    expect((heard.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({ id: 'report' })
  })
})

describe('what the menu offers', () => {
  it('offers everything to a person whose settings can be kept on the server', () => {
    run(stand(config(), true), config())
    expect(visibleItems()).toEqual([
      'mascot-menu-pause',
      'mascot-menu-quiet',
      'mascot-menu-dnd-hour',
      'mascot-menu-dnd-day',
      'mascot-menu-settings',
      'mascot-menu-hide',
    ])
    expect(byId('mascot-menu-settings').getAttribute('href')).toBe('/admin/screens/mascot')
  })

  it('leaves only pause and hide when the administrator has locked the settings', () => {
    const raw = config({ locked: true, api: null })
    run(stand(raw, true), raw)
    expect(visibleItems()).toEqual(['mascot-menu-pause', 'mascot-menu-hide'])
  })

  it('leaves them out for a guest too', () => {
    const raw = config({ show_on_login: true, api: null })
    run(stand(raw, false), raw)
    expect(visibleItems()).toEqual(['mascot-menu-pause', 'mascot-menu-quiet', 'mascot-menu-hide'])
  })

  it('leaves out the quiet item when the administrator has silenced the mascot, and stays quiet', () => {
    const raw = config({ quiet: true, quiet_forced: true })
    const s = stand(raw, true)
    run(s, raw)
    expect(visibleItems()).not.toContain('mascot-menu-quiet')
    s.emit('toast', { level: 'error' })
    expect(bubble().shown).toBe(false)
  })

  it('offers no settings link without the name of the screen', () => {
    const raw = config({ screen: null })
    run(stand(raw, true), raw)
    expect(visibleItems()).not.toContain('mascot-menu-settings')
  })

  it('takes the items that need the server away when the config is read again for a locked panel', () => {
    const h = run(stand(config(), true), config())
    h.apply(config({ locked: true, api: null }))
    expect(visibleItems()).toEqual(['mascot-menu-pause', 'mascot-menu-hide'])
  })

  it('takes the server items away from a guest after a sign-out', () => {
    const s = stand(config(), true)
    run(s, config())
    s.signOut()
    expect(visibleItems()).toEqual(['mascot-menu-pause', 'mascot-menu-quiet', 'mascot-menu-hide'])
  })
})

describe("the person's own choices", () => {
  it('pauses at once, tells the server, and keeps nothing in the browser once it is taken', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())

    openMenu()
    byId('mascot-menu-pause').click()
    expect(element()?.getAttribute('data-modifiers')).toContain('paused')
    expect(byId('mascot-menu-pause').getAttribute('aria-checked')).toBe('true')

    await vi.waitFor(() => expect(calls).toEqual([{ method: 'PUT', body: { paused: true } }]))
    await vi.waitFor(() => expect(loadPrefs().paused).toBeNull())
    expect(element()?.getAttribute('data-modifiers')).toContain('paused')
  })

  it('switches the phrases off and on', async () => {
    const { calls } = serverFetch()
    const s = stand(config(), true)
    run(s, config())

    openMenu()
    byId('mascot-menu-quiet').click()
    s.emit('toast', { level: 'error' })
    expect(bubble().shown).toBe(false)

    byId('mascot-menu-quiet').click()
    await vi.waitFor(() => expect(calls).toHaveLength(2))
    expect(calls.map((c) => c.body)).toEqual([{ quiet: true }, { quiet: false }])
  })

  it('hides by switching itself off on the server, and brings itself back', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())

    openMenu()
    byId('mascot-menu-hide').click()
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(byId('mascot-restore').hidden).toBe(false)
    await vi.waitFor(() => expect(calls.at(-1)?.body).toEqual({ enabled: false }))

    byId('mascot-restore').click()
    expect(element()?.hasAttribute('data-hidden')).toBe(false)
    await vi.waitFor(() => expect(calls.at(-1)?.body).toEqual({ enabled: true }))
  })

  it('keeps the choice in the browser when the server refuses, and shows no error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })))
    const s = stand(config(), true)
    run(s, config())

    openMenu()
    byId('mascot-menu-hide').click()

    await vi.waitFor(() => expect(loadPrefs().hidden).toBe(true))
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(s.warn).not.toHaveBeenCalled()
  })

  it('keeps a guest\'s choice in the browser without calling anything', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const raw = config({ show_on_login: true, api: null })
    run(stand(raw, false), raw)

    openMenu()
    byId('mascot-menu-pause').click()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(loadPrefs().paused).toBe(true)
  })

  it('follows a hide the server holds when the config says the mascot is off', () => {
    const raw = config({ enabled: false })
    run(stand(raw, true), raw)
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
  })
})

describe('do not disturb', () => {
  const HOUR = 3_600_000
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 29, 10, 30, 0) }))

  it('for an hour: tells the server and leaves the way back instead of the character', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())

    openMenu()
    byId('mascot-menu-dnd-hour').click()

    const until = new Date(2026, 11, 29, 11, 30, 0).getTime()
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(byId('mascot-restore').hidden).toBe(false)
    expect(byId('mascot-menu-button').hidden).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(calls).toEqual([{ method: 'PUT', body: { dnd_until: until } }])
  })

  it('until the end of the day: the next local midnight', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())

    openMenu()
    byId('mascot-menu-dnd-day').click()
    await vi.advanceTimersByTimeAsync(0)

    expect(calls).toEqual([{ method: 'PUT', body: { dnd_until: new Date(2026, 11, 30, 0, 0, 0, 0).getTime() } }])
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
  })

  it('still goes quiet in this session when the server refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })))
    const s = stand(config(), true)
    run(s, config())

    openMenu()
    byId('mascot-menu-dnd-hour').click()
    await vi.advanceTimersByTimeAsync(0)

    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(s.warn).not.toHaveBeenCalled()
  })

  it('ends early when the person takes the way back, and tells the server there is none now', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())
    openMenu()
    byId('mascot-menu-dnd-hour').click()
    await vi.advanceTimersByTimeAsync(0)

    byId('mascot-restore').click()
    await vi.advanceTimersByTimeAsync(0)

    expect(element()?.hasAttribute('data-hidden')).toBe(false)
    expect(byId('mascot-menu-button').hidden).toBe(false)
    expect(calls.at(-1)).toEqual({ method: 'PUT', body: { dnd_until: null } })
    // Nothing is left to come back by itself: the time that was set is over without a second return.
    await vi.advanceTimersByTimeAsync(HOUR)
    expect(element()?.hasAttribute('data-hidden')).toBe(false)
  })

  it('brings the character back by itself when the time is up', async () => {
    serverFetch()
    run(stand(config(), true), config())
    openMenu()
    byId('mascot-menu-dnd-hour').click()

    await vi.advanceTimersByTimeAsync(HOUR - 1000)
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)

    expect(element()?.hasAttribute('data-hidden')).toBe(false)
    expect(byId('mascot-menu-button').hidden).toBe(false)
  })

  it('stays after a config that was not just read, and ends when the server was just read with none', async () => {
    serverFetch()
    const h = run(stand(config(), true), config())
    openMenu()
    byId('mascot-menu-dnd-hour').click()

    h.apply(config())
    expect(element()?.hasAttribute('data-hidden')).toBe(true)

    h.apply(config({ hidden_until: null }), true)
    expect(element()?.hasAttribute('data-hidden')).toBe(false)
  })

  it('keeps the person\'s hide when the do not disturb ends', async () => {
    serverFetch()
    const h = run(stand(config(), true), config())
    openMenu()
    byId('mascot-menu-dnd-hour').click()

    h.apply(config({ enabled: false }), true)

    expect(element()?.hasAttribute('data-hidden')).toBe(true)
    expect(byId('mascot-restore').hidden).toBe(false)
  })

  it('cancels its timer when the mascot stops', async () => {
    serverFetch()
    const h = run(stand(config(), true), config())
    const set = vi.spyOn(globalThis, 'setTimeout')
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    openMenu()
    byId('mascot-menu-dnd-hour').click()
    const call = set.mock.calls.findIndex((args) => args[1] === HOUR)
    expect(call).toBeGreaterThanOrEqual(0)

    h.stop()

    expect(clear).toHaveBeenCalledWith(set.mock.results[call]?.value)
  })
})

describe('what it says', () => {
  it('welcomes a person by the first name, once, and remembers it', () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    run(stand(config(), true), config())
    expect(bubble()).toEqual({ shown: true, text: 'Hello, Ann' })
    expect(Number(localStorage.getItem('admin-mascot:welcome-at:v1'))).toBeGreaterThan(0)
  })

  it('speaks the language of the panel', () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    const s = stand(config(), true, { locale: 'ru' })
    run(s, config())
    expect(bubble().text).toBe('Привет, Ann')
  })

  it('keeps silent for the reactions that are off, and says nothing of it', () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    const raw = config({ disabled_reactions: ['welcome', 'error'] })
    const s = stand(raw, true)
    run(s, raw)
    expect(bubble().shown).toBe(false)

    s.emit('toast', { level: 'error' })
    expect(bubble().shown).toBe(false)
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('follows a newer list of reactions that are off', () => {
    const s = stand(config(), true)
    const h = run(s, config())
    h.apply(config({ disabled_reactions: ['error'] }))
    s.emit('toast', { level: 'error' })
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })
})

describe('the search hint', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 29, 10, 30, 0) }))

  it('tells a person about the shortcut after a few seconds, once', async () => {
    const { calls } = serverFetch({ seen: [] })
    const raw = config({ seen: [] })
    run(stand(raw, true), raw)

    await vi.advanceTimersByTimeAsync(5900)
    expect(bubble().shown).toBe(false)
    await vi.advanceTimersByTimeAsync(300)
    expect(bubble()).toEqual({ shown: true, text: 'Press Ctrl+K to search. Click me for the menu' })
    expect(calls).toEqual([{ method: 'PUT', body: { seen: ['search'] } }])
    // The server holds it now: nothing stays in the browser for the next person who signs in here.
    expect(loadPrefs().seen).toEqual([])
  })

  it('keeps the told hint in the browser when the server refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })))
    const raw = config({ seen: [] })
    run(stand(raw, true), raw)

    await vi.advanceTimersByTimeAsync(6500)

    expect(bubble().shown).toBe(true)
    expect(loadPrefs().seen).toEqual(['search'])
  })

  it('names the Command key on a Mac', async () => {
    serverFetch({ seen: [] })
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    const raw = config({ seen: [] })
    run(stand(raw, true), raw)

    await vi.advanceTimersByTimeAsync(6500)
    expect(bubble().text).toBe('Press \u2318K to search. Click me for the menu')
  })

  it('does not speak to a person who has already been told', async () => {
    run(stand(config(), true), config())
    await vi.advanceTimersByTimeAsync(10_000)
    expect(bubble().shown).toBe(false)
  })

  it('does not speak to a person on a panel with the mascot silenced', async () => {
    const raw = config({ seen: [], quiet: true, quiet_forced: true })
    run(stand(raw, true), raw)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(bubble().shown).toBe(false)
    expect(loadPrefs().seen).toEqual([])
  })

  it('is not repeated after the person has seen it, in a later session', async () => {
    serverFetch({ seen: [] })
    const raw = config({ seen: [] })
    run(stand(raw, true), raw)
    await vi.advanceTimersByTimeAsync(6500)
    expect(bubble().shown).toBe(true)

    handle?.stop()
    document.body.replaceChildren()
    // The next page load brings what the server now holds.
    const later = config({ seen: ['search'] })
    run(stand(later, true), later)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(bubble().shown).toBe(false)
  })
})

describe('what it reads of the panel', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 29, 10, 30, 0) }))

  it('thinks while a request is slow, and calms down after', async () => {
    const s = stand(config(), true)
    run(s, config())

    s.emit('request:start', { id: 1, background: false })
    await vi.advanceTimersByTimeAsync(1400)
    expect(element()?.getAttribute('data-state')).toBe('thinking')

    s.emit('request:end', { id: 1, ms: 1400, ok: true })
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('falls asleep when nobody touches anything, and wakes on a key', async () => {
    run(stand(config(), true), config())
    await vi.advanceTimersByTimeAsync(300_100)
    expect(element()?.getAttribute('data-state')).toBe('sleep')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('goes offline with the browser and back', () => {
    run(stand(config(), true), config())
    window.dispatchEvent(new Event('offline'))
    expect(element()?.getAttribute('data-state')).toBe('offline')
    window.dispatchEvent(new Event('online'))
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('wears the theme and the disguise of the panel', () => {
    const s = stand(config(), true)
    run(s, config())
    s.emit('theme:change', { theme: 'dark' })
    s.emit('auth:change', { authenticated: true, impersonating: true, rolePreview: false })
    expect(element()?.getAttribute('data-modifiers')).toBe('dark disguise')
  })

  it('looks at the pointer', () => {
    run(stand(config(), true), config())
    const look = vi.spyOn(element() as unknown as { look(x: number, y: number): void }, 'look')
    vi.spyOn(element() as unknown as { center(): { x: number; y: number } }, 'center').mockReturnValue({ x: 100, y: 100 })

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 300, clientY: 100 }))
    vi.advanceTimersByTime(20)

    expect(look).toHaveBeenCalledWith(1, 0)
  })

  it('lifts itself above the toast stack', async () => {
    const stack = document.createElement('div')
    stack.className = 'uid-toast-list'
    document.body.append(stack)
    const observed: Array<() => void> = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observed.push(callback)
        }
        observe(): void {}
        disconnect(): void {}
      },
    )
    const s = stand(config(), true)
    run(s, config())

    s.emit('toast', { level: 'info' })
    expect(observed).toHaveLength(1)
    observed[0]?.()
    // The stack is not laid out in the test, so there is nothing to step over.
    expect(element()?.style.getPropertyValue('--mascot-lift')).toBe('0px')
  })

  describe('the bar of unsaved changes', () => {
    function bar(testid: string): HTMLElement {
      const node = document.createElement('div')
      node.setAttribute('data-testid', testid)
      vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
        left: 200, right: 1000, top: 640, bottom: 696, width: 800, height: 56, x: 200, y: 640, toJSON: () => ({}),
      })
      return node
    }

    async function settle(): Promise<void> {
      await Promise.resolve()
      vi.advanceTimersByTime(200)
    }

    function standOnTheBottomRight(): void {
      run(stand(config(), true), config())
      vi.spyOn(element() as unknown as { naturalBox(): unknown }, 'naturalBox')
        .mockReturnValue({ left: 936, right: 1008, top: 612, bottom: 684 })
    }

    it.each(['form-savebar', 'screen-savebar'])('steps above %s and comes back when it is gone', async (testid) => {
      standOnTheBottomRight()
      const node = bar(testid)

      document.body.append(node)
      await settle()
      expect(element()?.style.getPropertyValue('--mascot-lift')).toBe('52px')

      node.remove()
      await settle()
      expect(element()?.style.getPropertyValue('--mascot-lift')).toBe('0px')
    })

    it('follows the page when it scrolls under the bar', async () => {
      standOnTheBottomRight()
      const node = bar('form-savebar')
      document.body.append(node)
      await settle()
      vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
        left: 200, right: 1000, top: 200, bottom: 256, width: 800, height: 56, x: 200, y: 200, toJSON: () => ({}),
      })

      window.dispatchEvent(new Event('scroll'))
      vi.advanceTimersByTime(50)

      expect(element()?.style.getPropertyValue('--mascot-lift')).toBe('0px')
    })

    it('does nothing for a bar that is not the panel\'s', async () => {
      standOnTheBottomRight()
      document.body.append(bar('something-else'))
      await settle()
      expect(element()?.style.getPropertyValue('--mascot-lift') ?? '').not.toBe('52px')
    })
  })
})

describe('dragging the character (PRS-07)', () => {
  const AT: Record<string, [number, number]> = {
    'top-left': [16, 16],
    'top-right': [912, 16],
    'bottom-left': [16, 712],
    'bottom-right': [912, 712],
  }

  /** A window of 1000 by 800, and a character that stands where its corner puts it. */
  function stage(): void {
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true })
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true })
    const node = element() as HTMLElement
    vi.spyOn(node, 'getBoundingClientRect').mockImplementation(() => {
      const [left, top] = AT[node.getAttribute('data-corner') ?? 'bottom-right'] as [number, number]
      return { left, top, right: left + 72, bottom: top + 72, width: 72, height: 72, x: left, y: top, toJSON: () => ({}) }
    })
  }

  /** The press in the middle of the character at the bottom right, taken to a point and let go. */
  function dragTo(x: number, y: number): void {
    const trigger = byId('mascot-menu-button')
    const at = (type: string, clientX: number, clientY: number): boolean =>
      trigger.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerId: 1, isPrimary: true, button: 0, bubbles: true, composed: true }))
    at('pointerdown', 948, 748)
    at('pointermove', x, y)
    at('pointerup', x, y)
  }

  /** The browser's copy is written again only when the server has answered: until then nothing of the drop is stored. */
  const serverTookIt = (): Promise<void> => vi.waitFor(() => expect(localStorage.getItem('admin-mascot:prefs:v1')).not.toBeNull())

  afterEach(() => {
    Reflect.deleteProperty(document.documentElement, 'clientWidth')
    Reflect.deleteProperty(document.documentElement, 'clientHeight')
  })

  it('takes the character to the corner it is let go in and tells the server, which then holds the corner and not the browser', async () => {
    const { calls } = serverFetch()
    run(stand(config(), true), config())
    stage()

    dragTo(100, 100)

    expect(element()?.getAttribute('data-corner')).toBe('top-left')
    await vi.waitFor(() => expect(calls).toEqual([{ method: 'PUT', body: { corner: 'top-left' } }]))
    await serverTookIt()
    expect(loadPrefs().corner).toBeNull()
    expect(element()?.getAttribute('data-corner')).toBe('top-left')
  })

  it('keeps the corner in the browser when the server refuses, and draws the character there on the next page', async () => {
    run(stand(config(), true), config())
    stage()
    dragTo(100, 100)
    await vi.waitFor(() => expect(loadPrefs().corner).toBe('top-left'))

    handle?.stop()
    document.body.replaceChildren()
    run(stand(config(), true), config())
    expect(element()?.getAttribute('data-corner')).toBe('top-left')
  })

  it('does not let a person whose settings the administrator has locked move it, and ignores a corner kept earlier', () => {
    const { fn } = serverFetch()
    localStorage.setItem('admin-mascot:prefs:v1', JSON.stringify({ quiet: null, paused: null, hidden: null, corner: 'top-right', seen: [] }))
    const raw = config({ locked: true })
    run(stand(raw, true), raw)
    stage()

    expect(element()?.hasAttribute('data-draggable')).toBe(false)
    expect(element()?.getAttribute('data-corner')).toBe('bottom-right')
    dragTo(100, 100)

    expect(element()?.getAttribute('data-corner')).toBe('bottom-right')
    expect(fn).not.toHaveBeenCalled()
  })

  it('keeps the move of a guest in the browser alone', () => {
    const { fn } = serverFetch()
    const raw = config({ show_on_login: true, api: null })
    run(stand(raw, false), raw)
    stage()

    dragTo(100, 700)

    expect(element()?.getAttribute('data-corner')).toBe('bottom-left')
    expect(loadPrefs().corner).toBe('bottom-left')
    expect(fn).not.toHaveBeenCalled()
  })

  it('goes back to what the server holds for the person once the administrator locks the panel', () => {
    const h = run(stand(config(), true), config())
    stage()
    dragTo(100, 100)
    expect(element()?.getAttribute('data-corner')).toBe('top-left')

    h.apply(config({ locked: true, api: null, corner: 'top-right' }))

    expect(element()?.getAttribute('data-corner')).toBe('top-right')
    expect(element()?.hasAttribute('data-draggable')).toBe(false)
  })

  it('follows a corner saved on the screen over a drop the server refused, and keeps the drop over a config read for another reason', async () => {
    const h = run(stand(config(), true), config())
    stage()
    dragTo(100, 100)
    await vi.waitFor(() => expect(loadPrefs().corner).toBe('top-left'))

    h.apply(config({ corner: 'bottom-left' }))
    expect(element()?.getAttribute('data-corner')).toBe('top-left')

    h.apply(config({ corner: 'top-right' }), true)
    expect(element()?.getAttribute('data-corner')).toBe('top-right')
    expect(loadPrefs().corner).toBeNull()
  })

  it('draws the corner of the person\'s config again after the person has dragged and the server has taken it', async () => {
    serverFetch()
    const h = run(stand(config(), true), config())
    stage()
    dragTo(100, 100)
    await serverTookIt()

    h.apply(config({ corner: 'bottom-left' }))

    expect(element()?.getAttribute('data-corner')).toBe('bottom-left')
  })
})

describe('a config read again', () => {
  it('moves the character to a new corner and size', () => {
    const h = run(stand(config(), true), config())
    h.apply(config({ corner: 'top-left', size: 's' }))
    expect(element()?.getAttribute('data-corner')).toBe('top-left')
    expect(element()?.getAttribute('data-size')).toBe('s')
  })

  it('takes the personal state of the server: paused on the screen means paused here', () => {
    const h = run(stand(config(), true), config())
    h.apply(config({ paused: true, enabled: false }))
    expect(element()?.getAttribute('data-modifiers')).toContain('paused')
    expect(element()?.hasAttribute('data-hidden')).toBe(true)
  })

  it('makes the quiet item go when the administrator silences the mascot', () => {
    const h = run(stand(config(), true), config())
    h.apply(config({ quiet: true, quiet_forced: true }))
    expect(visibleItems()).not.toContain('mascot-menu-quiet')
  })

  it('does nothing once stopped', () => {
    const h = run(stand(config(), true), config())
    h.stop()
    expect(() => h.apply(config({ corner: 'top-left' }))).not.toThrow()
    expect(element()).toBeNull()
  })
})

describe('the end of the mascot', () => {
  it('removes the character and every subscription when it is stopped (PRF-06)', () => {
    const s = stand(config(), true)
    const h = run(s, config())
    expect(s.anySize()).toBe(1)

    h.stop()
    expect(s.anySize()).toBe(0)
    expect(element()).toBeNull()
    // A late event finds nobody.
    expect(() => s.emit('toast', { level: 'error' })).not.toThrow()
  })

  it('removes every listener it added to the window and the document', () => {
    const added: Array<[string, unknown]> = []
    const removed: Array<[string, unknown]> = []
    for (const target of [window, document]) {
      const add = target.addEventListener.bind(target)
      const remove = target.removeEventListener.bind(target)
      vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: unknown, options?: unknown) => {
        added.push([type, listener])
        add(type, listener as EventListener, options as AddEventListenerOptions)
      })
      vi.spyOn(target, 'removeEventListener').mockImplementation((type: string, listener: unknown, options?: unknown) => {
        removed.push([type, listener])
        remove(type, listener as EventListener, options as EventListenerOptions)
      })
    }
    const h = run(stand(config(), true), config())
    const mine = added.filter(([type]) => ['online', 'offline', 'visibilitychange', 'pointermove', 'pointerdown', 'keydown'].includes(type))
    expect(mine.length).toBeGreaterThanOrEqual(6)

    h.stop()
    for (const [type, listener] of mine) expect(removed, type).toContainEqual([type, listener])
  })

  it('can be stopped twice', () => {
    const h = run(stand(config(), true), config())
    h.stop()
    expect(() => h.stop()).not.toThrow()
  })
})

describe('a failure inside the mascot (BHV-04)', () => {
  /** A person's name that cannot be read: the first thing the mascot needs to speak. */
  function broken(s: Stand): void {
    Object.defineProperty(s.ctx, 'user', {
      get() {
        throw new Error('user failed')
      },
    })
  }

  it('at the start takes the mascot down and tells the loader, and the panel goes on', () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    const s = stand(config(), true)
    broken(s)
    const h = host()

    expect(() => run(s, config(), h)).not.toThrow()

    expect(element()).toBeNull()
    expect(h.crashed).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith('The mascot stopped after an error: user failed')
    expect(s.anySize()).toBe(0)
  })

  it('in an event handler takes it down and the event goes on to the others', () => {
    const s = stand(config(), true)
    const h = host()
    run(s, config(), h)
    broken(s)
    const heard = vi.fn()
    s.ctx.events.on('toast', heard)

    expect(() => s.emit('toast', { level: 'error' })).not.toThrow()

    expect(element()).toBeNull()
    expect(h.crashed).toHaveBeenCalledTimes(1)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(s.anySize()).toBe(0)
  })

  it('in a menu action takes it down', () => {
    const h = host()
    const s = stand(config(), true)
    run(s, config(), h)
    openMenu()
    const failing = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('clock failed')
    })

    expect(() => byId('mascot-menu-dnd-hour').click()).not.toThrow()
    failing.mockRestore()

    expect(element()).toBeNull()
    expect(h.crashed).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith('The mascot stopped after an error: clock failed')
  })

  it('in a window listener takes it down', () => {
    const s = stand(config(), true)
    const h = host()
    run(s, config(), h)
    broken(s)
    const failing = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('clock failed')
    })

    window.dispatchEvent(new Event('offline'))
    failing.mockRestore()

    expect(element()).toBeNull()
    expect(h.crashed).toHaveBeenCalledTimes(1)
  })

  it('reports once however many things fail, and the loader is not asked twice', () => {
    const s = stand(config(), true)
    const h = host()
    run(s, config(), h)
    broken(s)

    s.emit('toast', { level: 'error' })
    s.emit('toast', { level: 'error' })

    expect(h.crashed).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledTimes(1)
  })

  it('names a thing that is not an Error in the warning', () => {
    const s = stand(config(), true)
    run(s, config(), host())
    Object.defineProperty(s.ctx, 'user', {
      get() {
        throw 'plain text'
      },
    })
    s.emit('toast', { level: 'error' })
    expect(s.warn).toHaveBeenCalledWith('The mascot stopped after an error: plain text')
  })
})

describe('the signals of the companion packages', () => {
  const notice = (level: string | null, added = 1): { unread: number; added: number; level: string | null } => ({ unread: added, added, level })

  it('cheers at a new success notification and shows the error of an error one', () => {
    const s = stand(config(), true)
    run(s, config())
    s.emit('notifications:change', notice('success'))
    expect(element()?.getAttribute('data-state')).toBe('success')

    s.emit('notifications:change', notice('error'))
    expect(element()?.getAttribute('data-state')).toBe('error')
  })

  it('does not react to a notification that was read, or to an info one', () => {
    const s = stand(config(), true)
    run(s, config())
    s.emit('notifications:change', notice('success', 0))
    s.emit('notifications:change', notice('info'))
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('says a line for a warning only when the config turns the lines on', () => {
    const quiet = stand(config(), true)
    run(quiet, config())
    quiet.emit('notifications:change', notice('warning'))
    expect(bubble().shown).toBe(false)
    handle?.stop()

    const loud = stand(config({ signal_phrases: true }), true)
    run(loud, config({ signal_phrases: true }))
    loud.emit('notifications:change', notice('warning'))
    expect(bubble()).toEqual({ shown: true, text: 'New notification' })
  })

  it('wears a badge, in the colour of the worst status, while an indicator is not fine', () => {
    const s = stand(config(), true)
    run(s, config())
    expect(element()?.getAttribute('data-modifiers')).toBe('')
    expect(element()?.hasAttribute('data-concern')).toBe(false)

    s.emit('status:change', { key: 'admin.health', status: 'warning' })
    expect(element()?.getAttribute('data-modifiers')).toBe('concern')
    expect(element()?.getAttribute('data-concern')).toBe('warning')
    expect(shadow().querySelector('svg')?.getAttribute('data-modifiers')).toBe('concern')
    expect(byId('mascot-concern')).not.toBeNull()

    s.emit('status:change', { key: 'admin.jobs', status: 'error' })
    expect(element()?.getAttribute('data-concern')).toBe('error')

    s.emit('status:change', { key: 'admin.health', status: 'ok' })
    s.emit('status:change', { key: 'admin.jobs', status: 'ok' })
    expect(element()?.getAttribute('data-modifiers')).toBe('')
    expect(element()?.hasAttribute('data-concern')).toBe(false)
  })

  it('says the line about the top bar once, at the step into error, when the config turns the lines on', () => {
    const raw = config({ signal_phrases: true })
    const s = stand(raw, true)
    run(s, raw)
    s.emit('status:change', { key: 'admin.health', status: 'error' })
    expect(bubble()).toEqual({ shown: true, text: 'There is a warning in the top bar' })
  })

  it('shows no badge and no line while the reaction is switched off', () => {
    const raw = config({ signal_phrases: true, disabled_reactions: ['concern'] })
    const s = stand(raw, true)
    run(s, raw)
    s.emit('status:change', { key: 'admin.health', status: 'error' })
    expect(element()?.getAttribute('data-modifiers')).toBe('')
    expect(element()?.hasAttribute('data-concern')).toBe(false)
    expect(bubble().shown).toBe(false)
  })
})
