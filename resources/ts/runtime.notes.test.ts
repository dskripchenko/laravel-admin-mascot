import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NotesHandle, NotesKit, NotesModule } from './notesKit'
import { start, type RuntimeHandle } from './runtime'
import { stand, type Stand } from './testkit'

const API = '/api/admin/mascot_prefs'
const NOTES_API = '/api/admin/mascot_notes'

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
    phrases: { en: { 'menu.notes': 'Notes', 'menu.notes-unavailable': 'Notes are not available now.', 'help.close': 'Close' } },
    menu: { items: [], dropped: 0 },
    help: { api: '/api/admin/mascot_help', keys: ['dashboard'], search: false, ask: false, support: null, version: '1.87.0' },
    notes: { api: NOTES_API, pending: false },
    ...over,
  }
}

let handle: RuntimeHandle | null = null
let fetchStub: ReturnType<typeof vi.fn>
const kits: NotesKit[] = []
const started = vi.fn()
const module_: { open: ReturnType<typeof vi.fn<(id?: number) => void>>; stop: ReturnType<typeof vi.fn<() => void>> } = {
  open: vi.fn<(id?: number) => void>(),
  stop: vi.fn<() => void>(),
}
const loadNotes = vi.fn<() => Promise<NotesModule>>()

const ok = async (): Promise<NotesModule> => ({
  start(kit: NotesKit): NotesHandle {
    kits.push(kit)
    started()
    return module_
  },
})

function run(s: Stand): { crashed: ReturnType<typeof vi.fn<() => void>> } {
  const host = { crashed: vi.fn<() => void>() }
  handle = start(s.ctx, s.ctx.config, host, { loadNotes })
  return host
}

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement | null => shadow().querySelector(`[data-testid="${id}"]`)
const need = (id: string): HTMLElement => byId(id) as HTMLElement
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5))
const offered = (): boolean => byId('mascot-menu-notes') !== null && !(need('mascot-menu-notes') as HTMLElement).hidden

async function choose(): Promise<void> {
  need('mascot-menu-notes').click()
  await settle()
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  history.pushState({}, '', '/admin/dashboard')
  fetchStub = vi.fn(async () => new Response('{}', { status: 500 }))
  vi.stubGlobal('fetch', fetchStub)
  kits.length = 0
  started.mockClear()
  module_.open.mockClear()
  module_.stop.mockClear()
  loadNotes.mockReset()
  loadNotes.mockImplementation(ok)
})

afterEach(() => {
  handle?.stop()
  handle = null
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  history.pushState({}, '', '/')
})

describe('the item "Notes" (NTE-09)', () => {
  it('is offered when the page says the person has notes', () => {
    run(stand(config(), true))
    expect(offered()).toBe(true)
    expect(need('mascot-menu-notes').textContent).toBe('Notes')
    expect(need('mascot-menu-notes').getAttribute('role')).toBe('menuitem')
  })

  it.each([
    ['the page has no notes for this person', { notes: null }],
    ['the page names a way that is not a path of the site', { notes: { api: 'https://evil.test/x', pending: false } }],
  ])('is not offered when %s', (_name, over) => {
    run(stand(config(over), true))
    expect(offered()).toBe(false)
  })

  it('is not offered to a guest on the login page', () => {
    run(stand(config({ show_on_login: true }), false))
    expect(offered()).toBe(false)
  })

  it('is taken away with the sign-out, and the module goes with it', async () => {
    const s = stand(config(), true)
    run(s)
    await choose()
    expect(started).toHaveBeenCalledTimes(1)
    s.signOut()
    expect(offered()).toBe(false)
    expect(module_.stop).toHaveBeenCalledTimes(1)
  })
})

describe('the module of the notes (NTE-10)', () => {
  it('is not fetched while nobody needs it', async () => {
    run(stand(config(), true))
    await settle()
    expect(loadNotes).not.toHaveBeenCalled()
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('is fetched when the item is chosen, started once and opened', async () => {
    run(stand(config(), true))
    await choose()
    expect(loadNotes).toHaveBeenCalledTimes(1)
    expect(started).toHaveBeenCalledTimes(1)
    expect(module_.open).toHaveBeenCalledTimes(1)
    expect(byId('mascot-menu')?.hidden).toBe(true)
  })

  it('is not fetched a second time for the second choice, only opened again', async () => {
    run(stand(config(), true))
    await choose()
    await choose()
    expect(loadNotes).toHaveBeenCalledTimes(1)
    expect(started).toHaveBeenCalledTimes(1)
    expect(module_.open).toHaveBeenCalledTimes(2)
  })

  it('is fetched once for two choices made while the file is on its way', async () => {
    let arrive: (module: NotesModule) => void = () => undefined
    loadNotes.mockImplementation(() => new Promise<NotesModule>((resolve) => (arrive = resolve)))
    run(stand(config(), true))
    need('mascot-menu-notes').click()
    need('mascot-menu-notes').click()
    arrive(await ok())
    await settle()
    expect(loadNotes).toHaveBeenCalledTimes(1)
    expect(module_.open).toHaveBeenCalledTimes(1)
  })

  it('is fetched at the start, and not opened, when a reminder waits', async () => {
    run(stand(config({ notes: { api: NOTES_API, pending: true } }), true))
    await settle()
    expect(started).toHaveBeenCalledTimes(1)
    expect(module_.open).not.toHaveBeenCalled()
  })

  it('is fetched when a config that brings a waiting reminder comes after the start', async () => {
    const s = stand(config(), true)
    run(s)
    await settle()
    expect(loadNotes).not.toHaveBeenCalled()
    handle?.apply(config({ notes: { api: NOTES_API, pending: true } }))
    await settle()
    expect(started).toHaveBeenCalledTimes(1)
  })

  it('is stopped when a newer config says the notes are gone', async () => {
    run(stand(config(), true))
    await choose()
    handle?.apply(config({ notes: null }))
    expect(module_.stop).toHaveBeenCalledTimes(1)
    expect(offered()).toBe(false)
  })

  it('is stopped with the runtime', async () => {
    run(stand(config(), true))
    await choose()
    handle?.stop()
    handle = null
    expect(module_.stop).toHaveBeenCalledTimes(1)
  })

  it('is dropped when the person left while the file was on its way', async () => {
    let arrive: (module: NotesModule) => void = () => undefined
    loadNotes.mockImplementation(() => new Promise<NotesModule>((resolve) => (arrive = resolve)))
    const s = stand(config(), true)
    run(s)
    need('mascot-menu-notes').click()
    s.signOut()
    arrive(await ok())
    await settle()
    expect(started).not.toHaveBeenCalled()
  })

  it('says the notes are not available when the file does not come, and goes on with the rest', async () => {
    loadNotes.mockRejectedValue(new Error('404'))
    const host = run(stand(config(), true))
    need('mascot-menu-notes').click()
    await settle()
    expect(shadow().textContent).toContain('Notes are not available now.')
    expect(host.crashed).not.toHaveBeenCalled()
    expect(element()?.isConnected).toBe(true)

    loadNotes.mockImplementation(ok)
    await choose()
    expect(started).toHaveBeenCalledTimes(1)
  })

  it('does not say it when the file was not asked for by the person', async () => {
    loadNotes.mockRejectedValue(new Error('404'))
    run(stand(config({ notes: { api: NOTES_API, pending: true } }), true))
    await settle()
    expect(shadow().textContent).not.toContain('Notes are not available now.')
  })

  it('ends the mascot, not the page, when the module is not a module', async () => {
    loadNotes.mockResolvedValue({} as NotesModule)
    const host = run(stand(config(), true))
    need('mascot-menu-notes').click()
    await settle()
    expect(host.crashed).toHaveBeenCalledTimes(1)
  })
})

describe('the kit the runtime gives the module', () => {
  async function kit(s: Stand = stand(config(), true)): Promise<NotesKit> {
    run(s)
    await choose()
    return kits[0] as NotesKit
  }

  it('calls the notes API of the page with the session, the language and the token, the text only in the body (SAF-13)', async () => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="csrf-token" content="tok-1">')
    fetchStub.mockImplementation(async () => new Response(JSON.stringify({ success: true, payload: { ok: 1 } }), { status: 200 }))
    const k = await kit()
    const got = await k.call('POST', 'store', { text: 'secret-7391' })
    expect(got).toEqual({ status: 200, payload: { ok: 1 } })
    const [url, init] = fetchStub.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }]
    expect(url).toBe(`${NOTES_API}/store`)
    expect(url).not.toContain('secret')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('same-origin')
    expect(init.headers['X-Admin-Locale']).toBe('en')
    expect(init.headers['X-CSRF-TOKEN']).toBe('tok-1')
    expect(init.body).toBe('{"text":"secret-7391"}')
    document.head.querySelector('meta[name="csrf-token"]')?.remove()
  })

  it('reads with a GET that carries no body and no token', async () => {
    fetchStub.mockImplementation(async () => new Response('not json', { status: 502 }))
    const k = await kit()
    expect(await k.call('GET', 'index')).toEqual({ status: 502, payload: null })
    const [, init] = fetchStub.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }]
    expect(init.method).toBe('GET')
    expect(init.body).toBeUndefined()
    expect(init.headers['X-CSRF-TOKEN']).toBeUndefined()
  })

  it('tells a network failure as status 0', async () => {
    fetchStub.mockRejectedValue(new TypeError('offline'))
    const k = await kit()
    expect(await k.call('GET', 'due')).toEqual({ status: 0, payload: null })
  })

  it('has the words of the runtime for the moments before the words of the card', async () => {
    const k = await kit()
    expect(k.labels).toEqual({ title: 'Notes', close: 'Close', unavailable: 'Notes are not available now.' })
    expect(k.locale()).toBe('en')
  })

  it('opens the card of the notes, which a new page does not take away, and tells the module when it is gone', async () => {
    const s = stand(config(), true)
    const k = await kit(s)
    const onClose = vi.fn()
    const place = k.card({ title: 'Notes', closeLabel: 'Close', onClose })
    expect(place).not.toBeNull()
    expect(byId('mascot-card')?.hasAttribute('data-own')).toBe(true)
    expect(byId('mascot-card-body')).toBe(place)
    s.emit('page:enter', { kind: 'resource' })
    expect(byId('mascot-card')).not.toBeNull()
    need('mascot-card-close').click()
    expect(byId('mascot-card')).toBeNull()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tells the module its card is gone when another card takes its place, once', async () => {
    const k = await kit()
    const onClose = vi.fn()
    k.card({ title: 'Notes', closeLabel: 'Close', onClose })
    shadow().querySelector('.card-close')
    k.card({ title: 'Notes', closeLabel: 'Close', onClose: vi.fn() })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes the card on request, and only a card of the notes', async () => {
    const k = await kit()
    const onClose = vi.fn()
    k.card({ title: 'Notes', closeLabel: 'Close', onClose })
    k.closeCard()
    expect(byId('mascot-card')).toBeNull()
    expect(onClose).toHaveBeenCalledTimes(1)
    k.closeCard()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('gives no card and no layer while no character is drawn', async () => {
    const k = await kit()
    handle?.stop()
    handle = null
    expect(k.card({ title: 'Notes', closeLabel: 'Close', onClose: vi.fn() })).toBeNull()
    expect(k.layer()).toBeNull()
  })

  it('gives a live region that takes no focus for the reminders', async () => {
    const k = await kit()
    const layer = k.layer()
    expect(layer?.getAttribute('role')).toBe('status')
    expect(layer?.getAttribute('aria-live')).toBe('polite')
    expect(layer?.parentNode).toBe(byId('mascot-reminders')?.parentNode)
    expect(k.layer()).toBe(layer)
  })

  it('puts the focus back on the open card of the notes, or on the button of the character', async () => {
    const k = await kit()
    const focused = (): string | null | undefined => shadow().activeElement?.getAttribute('data-testid')
    k.refocus()
    expect(focused()).toBe('mascot-menu-button')
    k.card({ title: 'Notes', closeLabel: 'Close', onClose: vi.fn() })
    byId('mascot-menu-button')?.focus()
    k.refocus()
    expect(focused()).toBe('mascot-card')
  })

  it('keeps the styles of the module through a redraw of the character', async () => {
    const k = await kit()
    k.styles('.mark-of-notes { color: red }')
    const text = (): string =>
      [...(shadow().adoptedStyleSheets ?? [])].map((sheet) => [...sheet.cssRules].map((rule) => rule.cssText).join('')).join('') +
      [...shadow().querySelectorAll('style')].map((node) => node.textContent).join('')
    expect(text()).toContain('mark-of-notes')
    handle?.apply(config({ pack: { id: 'x', url: null } }))
    expect(text()).toContain('mark-of-notes')
  })

  it('stands for a handler that fails: the mascot ends, the page does not', async () => {
    const host = { crashed: vi.fn<() => void>() }
    const s = stand(config(), true)
    handle = start(s.ctx, s.ctx.config, host, { loadNotes })
    await choose()
    const k = kits[0] as NotesKit
    k.safe(() => {
      throw new Error('boom')
    })()
    expect(host.crashed).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalled()
  })
})

describe('a safe moment for a reminder (CHR-06, NTE-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(Date.parse('2027-01-01T10:00:00Z'))
    localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  })

  async function ready(s: Stand = stand(config(), true)): Promise<NotesKit> {
    run(s)
    need('mascot-menu-notes').click()
    await vi.advanceTimersByTimeAsync(0)
    return kits[0] as NotesKit
  }

  it('is there when the character is at rest', async () => {
    const k = await ready()
    expect(k.canNotify()).toBe(true)
  })

  it('is not there while the menu is open, and is when it is closed', async () => {
    const k = await ready()
    need('mascot-menu-button').click()
    expect(k.canNotify()).toBe(false)
    need('mascot-menu-button').click()
    expect(k.canNotify()).toBe(true)
  })

  it('is not there over a card of the help, but is over the card of the notes', async () => {
    const s = stand(config({ help: { api: '/api/admin/mascot_help', keys: [], search: false, ask: true, support: null, version: '1.87.0' } }), true)
    const k = await ready(s)
    k.card({ title: 'Notes', closeLabel: 'Close', onClose: vi.fn() })
    expect(k.canNotify()).toBe(true)
    need('mascot-menu-ask').click()
    expect(byId('mascot-ask-input')).not.toBeNull()
    expect(k.canNotify()).toBe(false)
    need('mascot-card-close').click()
    expect(k.canNotify()).toBe(true)
  })

  it('is not there when the browser is offline, nor for ten seconds after it is back', async () => {
    const k = await ready()
    window.dispatchEvent(new Event('offline'))
    await vi.advanceTimersByTimeAsync(10)
    expect(k.canNotify()).toBe(false)
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(5000)
    expect(k.canNotify()).toBe(false)
    await vi.advanceTimersByTimeAsync(6000)
    expect(k.canNotify()).toBe(true)
  })

  it('is not there while a field of secret is focused (privacy)', async () => {
    const s = stand(config(), true)
    const k = await ready(s)
    s.emit('field:focus', { sensitive: true, kind: 'password' })
    await vi.advanceTimersByTimeAsync(10)
    expect(k.canNotify()).toBe(false)
    s.emit('field:blur', {})
    await vi.advanceTimersByTimeAsync(11_000)
    expect(k.canNotify()).toBe(true)
  })

  it('is not there when the character is hidden', async () => {
    const k = await ready()
    handle?.apply(config({ hidden_until: null }))
    ;(element() as HTMLElement).hidden = true
    expect(k.canNotify()).toBe(false)
  })

  it('is not there for a person who has signed out', async () => {
    const s = stand(config(), true)
    const k = await ready(s)
    s.signOut()
    expect(k.canNotify()).toBe(false)
  })
})

describe('what the notes never touch (SAF-13, ADR-004)', () => {
  it('keeps the text of a note out of the storages, the attributes and the bus', async () => {
    const SECRET = 'secret-7391'
    const s = stand(config(), true)
    const seen: unknown[] = []
    s.ctx.events.onAny((name: string, payload: unknown) => seen.push([name, payload]))
    run(s)
    await choose()
    const k = kits[0] as NotesKit
    const place = k.card({ title: 'Notes', closeLabel: 'Close', onClose: vi.fn() }) as HTMLElement
    const field = document.createElement('textarea')
    place.append(field)
    field.value = SECRET
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new Event('change', { bubbles: true }))
    s.emit('field:focus', { sensitive: false, kind: 'text' })

    const stored = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie
    expect(stored).not.toContain(SECRET)
    const attributes = [...shadow().querySelectorAll('*'), ...document.querySelectorAll('*')].flatMap((node) =>
      [...node.attributes].map((attribute) => attribute.value),
    )
    expect(attributes.join('|')).not.toContain(SECRET)
    expect(JSON.stringify(seen)).not.toContain(SECRET)
    expect(location.href).not.toContain(SECRET)
  })
})
