import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start, type RuntimeHandle } from './runtime'
import { stand, type Stand } from './testkit'

const API = '/api/admin/mascot_prefs'
const HELP_API = '/api/admin/mascot_help'

function help(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { api: HELP_API, keys: ['r/clients', 'dashboard', 'screens/mascot'], search: true, support: null, version: '1.86.0', ...over }
}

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
    phrases: { en: {}, ru: { 'menu.hint': 'Подсказка', 'help.none': 'Для этого экрана подсказки нет' } },
    menu: { items: [], dropped: 0 },
    help: help(),
    ...over,
  }
}

const mail = { type: 'mail', target: 'support@example.test', label: { en: 'Write to us', ru: 'Написать нам' } }

let handle: RuntimeHandle | null = null
let fetchStub: ReturnType<typeof vi.fn>

/** What the hint endpoint answers. */
const card = (payload: Record<string, unknown>) =>
  vi.fn(async () => new Response(JSON.stringify({ success: true, payload }), { status: 200 }))

function run(s: Stand, raw: unknown = s.ctx.config): RuntimeHost {
  const host = { crashed: vi.fn<() => void>() }
  handle = start(s.ctx, raw, host)
  return host
}
type RuntimeHost = { crashed: ReturnType<typeof vi.fn<() => void>> }

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement | null => shadow().querySelector(`[data-testid="${id}"]`)
const need = (id: string): HTMLElement => byId(id) as HTMLElement
const cardNow = (): HTMLElement | null => byId('mascot-card')
const ring = (): HTMLElement | null => byId('mascot-point-ring')
const offered = (): string[] =>
  Array.from(shadow().querySelectorAll<HTMLElement>('.menu > *'))
    .filter((node) => !node.hidden)
    .map((node) => node.getAttribute('data-testid') ?? '')
    .filter((id) => /hint|search|support/.test(id))

function goTo(path: string, s: Stand): void {
  history.pushState({}, '', path)
  s.emit('page:enter', { kind: 'resource' })
}

function stub(id: string, rect: { left: number; top: number; width: number; height: number } = { left: 10, top: 20, width: 100, height: 30 }): { node: HTMLElement; rect: typeof rect } {
  const node = document.createElement('div')
  node.setAttribute('data-testid', id)
  const box = { ...rect }
  vi.spyOn(node, 'getBoundingClientRect').mockImplementation(
    () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }) as DOMRect,
  )
  document.body.append(node)
  return { node, rect: box }
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  history.pushState({}, '', '/admin/r/clients')
  fetchStub = vi.fn(async () => new Response('{}', { status: 500 }))
  vi.stubGlobal('fetch', fetchStub)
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

describe('the hint of a screen (HLP-01)', () => {
  it('is offered on a screen the server named, and only there', () => {
    const s = stand(config(), true)
    run(s)
    expect(offered()).toContain('mascot-menu-hint')

    goTo('/admin/r/orders', s)
    expect(offered()).not.toContain('mascot-menu-hint')

    goTo('/admin/', s)
    expect(offered()).toContain('mascot-menu-hint')

    goTo('/admin/profile', s)
    expect(offered()).not.toContain('mascot-menu-hint')
  })

  it('asks the server for nothing until the person picks it', () => {
    run(stand(config(), true))
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('shows the card the server gives, with the key as the only thing it sent', async () => {
    fetchStub = card({ title: 'Clients', text: 'Where the clients are kept.', url: '/docs/clients', point: null })
    vi.stubGlobal('fetch', fetchStub)
    history.pushState({}, '', '/admin/r/clients/9f3a-77/edit?tab=billing&q=secret#top')
    const s = stand(config(), true)
    run(s)

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    expect(need('mascot-card-title').textContent).toBe('Clients')
    expect(need('mascot-card-text').textContent).toBe('Where the clients are kept.')
    expect(need('mascot-card-link').getAttribute('href')).toBe('/docs/clients')
    expect(need('mascot-card-link').textContent).toBe('More')
    expect(fetchStub).toHaveBeenCalledTimes(1)
    const [url, init] = fetchStub.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(`${HELP_API}/hint?key=r%2Fclients`)
    expect(init.body).toBeUndefined()
  })

  it('carries the language of the panel', async () => {
    fetchStub = card({ title: 'Клиенты', text: 'Тут клиенты.' })
    vi.stubGlobal('fetch', fetchStub)
    const s = stand(config(), true, { locale: 'ru' })
    s.ctx.locale = 'ru'
    run(s)

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    const init = fetchStub.mock.calls[0]?.[1] as RequestInit
    expect(init.headers).toMatchObject({ 'X-Admin-Locale': 'ru' })
    expect(need('mascot-card-close').textContent).toBe('Close')
  })

  it.each([
    ['a refusal', () => vi.fn(async () => new Response('{}', { status: 404 }))],
    ['a failure of the server', () => vi.fn(async () => new Response('{}', { status: 500 }))],
    [
      'the network',
      () =>
        vi.fn(async () => {
          throw new TypeError('offline')
        }),
    ],
  ])('tells %s as no hint, and never says why', async (_name, make) => {
    vi.stubGlobal('fetch', make())
    run(stand(config(), true))

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    expect(need('mascot-card-title').textContent).toBe('Hint for this screen')
    expect(need('mascot-card-text').textContent).toBe('There is no hint for this screen')
    expect(byId('mascot-card-link')).toBeNull()
  })

  it('speaks the language of the panel in the card it makes itself', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
    const s = stand(config(), true)
    s.ctx.locale = 'ru'
    run(s)

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    expect(need('mascot-card-title').textContent).toBe('Подсказка')
    expect(need('mascot-card-text').textContent).toBe('Для этого экрана подсказки нет')
  })

  it('drops an answer that comes after the person has gone to another screen', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const s = stand(config(), true)
    run(s)

    need('mascot-menu-hint').click()
    goTo('/admin/r/orders', s)
    answer(new Response(JSON.stringify({ success: true, payload: { title: 'Clients', text: 'Late.' } }), { status: 200 }))
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(cardNow()).toBeNull()
  })

  it('goes when the person goes to another screen', async () => {
    vi.stubGlobal('fetch', card({ title: 'Clients', text: 'x' }))
    const s = stand(config(), true)
    run(s)
    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    goTo('/admin/r/orders', s)

    expect(cardNow()).toBeNull()
  })

  it('goes with the sign-out, and the next person is offered nothing of it', async () => {
    vi.stubGlobal('fetch', card({ title: 'Clients', text: 'x' }))
    const s = stand(config({ help: help({ support: mail }) }), true)
    run(s)
    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())

    s.signOut()

    expect(cardNow()).toBeNull()
    expect(offered()).toEqual([])
  })

  it('is not offered for a guest, nor with a config that has no help in it', () => {
    run(stand(config({ show_on_login: true, help: null }), false))
    expect(offered()).toEqual([])
    handle?.stop()
    document.body.replaceChildren()

    const raw = config()
    delete raw['help']
    run(stand(raw, true), raw)
    expect(offered()).toEqual([])
  })

  it('is offered again when the panel reads a newer config with the screen in it', () => {
    const s = stand(config({ help: help({ keys: [] }) }), true)
    run(s)
    expect(offered()).not.toContain('mascot-menu-hint')

    handle?.apply(config())
    expect(offered()).toContain('mascot-menu-hint')
  })
})

describe('the ring around the place a hint points at (R-18)', () => {
  const pointing = { title: 'Search', text: 'It is up here.', point: 'topbar-search' }

  async function open(s: Stand): Promise<void> {
    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(cardNow()).not.toBeNull())
    void s
  }

  it('is drawn around the element the card names, and the character points', async () => {
    vi.stubGlobal('fetch', card(pointing))
    stub('topbar-search', { left: 300, top: 8, width: 240, height: 32 })
    const s = stand(config(), true)
    run(s)

    await open(s)

    const drawn = ring() as HTMLElement
    expect(drawn.getAttribute('aria-hidden')).toBe('true')
    expect(drawn.style.getPropertyValue('left')).toBe('296px')
    expect(drawn.style.getPropertyValue('top')).toBe('4px')
    expect(element()?.getAttribute('data-state')).toBe('point-at')
  })

  it('goes with Esc, with the close button and with the next page', async () => {
    vi.stubGlobal('fetch', card(pointing))
    stub('topbar-search')
    const s = stand(config(), true)
    run(s)

    await open(s)
    cardNow()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(ring()).toBeNull()
    expect(element()?.getAttribute('data-state')).toBe('idle')

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(ring()).not.toBeNull())
    need('mascot-card-close').click()
    expect(ring()).toBeNull()

    need('mascot-menu-hint').click()
    await vi.waitFor(() => expect(ring()).not.toBeNull())
    goTo('/admin/r/orders', s)
    expect(ring()).toBeNull()
    expect(cardNow()).toBeNull()
  })

  it('gives the card without a ring, and no error, when the element is not there, is hidden or is out of the window', async () => {
    vi.stubGlobal('fetch', card({ ...pointing, point: 'missing-element' }))
    const s = stand(config(), true)
    const host = run(s)
    await open(s)
    expect(ring()).toBeNull()
    expect(element()?.getAttribute('data-state')).toBe('idle')

    need('mascot-card-close').click()
    stub('hidden-one', { left: 0, top: 0, width: 0, height: 0 })
    vi.stubGlobal('fetch', card({ ...pointing, point: 'hidden-one' }))
    await open(s)
    expect(ring()).toBeNull()

    need('mascot-card-close').click()
    stub('far-below', { left: 10, top: window.innerHeight + 100, width: 50, height: 20 })
    vi.stubGlobal('fetch', card({ ...pointing, point: 'far-below' }))
    await open(s)
    expect(ring()).toBeNull()

    expect(host.crashed).not.toHaveBeenCalled()
    expect(s.warn).not.toHaveBeenCalled()
  })

  it('follows the element while the page scrolls, goes when it is out of sight and comes back with it', async () => {
    vi.stubGlobal('fetch', card(pointing))
    const target = stub('topbar-search', { left: 300, top: 100, width: 240, height: 32 })
    const s = stand(config(), true)
    run(s)
    await open(s)

    target.rect.top = 60
    window.dispatchEvent(new Event('scroll'))
    await vi.waitFor(() => expect(ring()?.style.getPropertyValue('top')).toBe('56px'))

    target.rect.top = -200
    window.dispatchEvent(new Event('scroll'))
    await vi.waitFor(() => expect(ring()).toBeNull())
    expect(cardNow()).not.toBeNull()

    target.rect.top = 30
    window.dispatchEvent(new Event('resize'))
    await vi.waitFor(() => expect(ring()?.style.getPropertyValue('top')).toBe('26px'))
  })

  it('stops listening to the page when the card is gone', async () => {
    vi.stubGlobal('fetch', card(pointing))
    stub('topbar-search')
    const s = stand(config(), true)
    run(s)
    await open(s)
    const removed = vi.spyOn(window, 'removeEventListener')

    need('mascot-card-close').click()

    expect(removed.mock.calls.map((call) => call[0])).toEqual(expect.arrayContaining(['scroll', 'resize']))
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(ring()).toBeNull()
  })

  it('does not point from the card of a hint that names no element', async () => {
    vi.stubGlobal('fetch', card({ title: 'Clients', text: 'x', point: null }))
    stub('topbar-search')
    const s = stand(config(), true)
    run(s)
    await open(s)
    expect(ring()).toBeNull()
  })
})

describe('the search (HLP-02)', () => {
  const open = vi.fn<() => void>()

  beforeEach(() => open.mockClear())

  it('opens the search of the panel and asks nothing of the server', () => {
    run(stand(config(), true, { search: { open } }))
    expect(offered()).toContain('mascot-menu-search')

    need('mascot-menu-search').click()

    expect(open).toHaveBeenCalledTimes(1)
    expect(fetchStub).not.toHaveBeenCalled()
    expect((need('mascot-menu') as HTMLElement).hidden).toBe(true)
  })

  it('is not offered when the project switched it off', () => {
    run(stand(config({ help: help({ search: false }) }), true, { search: { open } }))
    expect(offered()).not.toContain('mascot-menu-search')
  })

  it('is not offered by a core that cannot open it, and nothing fails', () => {
    const s = stand(config(), true)
    const host = run(s)
    expect(s.ctx.search).toBeUndefined()
    expect(offered()).not.toContain('mascot-menu-search')
    expect(host.crashed).not.toHaveBeenCalled()
  })

  it('is not offered for a guest, and is taken away at the sign-out', () => {
    const s = stand(config(), true, { search: { open } })
    run(s)
    s.signOut()
    expect(offered()).toEqual([])
  })

  it('takes the mascot down, and not the panel, if the search of the panel fails', () => {
    const failing = vi.fn(() => {
      throw new Error('the palette is gone')
    })
    const s = stand(config(), true, { search: { open: failing } })
    const host = run(s)

    need('mascot-menu-search').click()

    expect(host.crashed).toHaveBeenCalledTimes(1)
  })
})

describe('the support (HLP-03)', () => {
  const offeredSupport = (): HTMLElement | null => byId('mascot-menu-support')

  it('is not offered when the project has none, or a wrong one', () => {
    run(stand(config(), true))
    expect(offered()).not.toContain('mascot-menu-support')
    handle?.stop()
    document.body.replaceChildren()

    for (const support of [
      { type: 'link', target: 'javascript:alert(1)' },
      { type: 'mail', target: 'not-an-address' },
      { type: 'webhook', target: 'https://example.test/hook' },
      { type: 'link' },
    ]) {
      run(stand(config({ help: help({ support }) }), true))
      expect(offered()).not.toContain('mascot-menu-support')
      handle?.stop()
      document.body.replaceChildren()
    }
  })

  it('is offered under the project\'s own label in the language of the panel, or under the mascot\'s own', () => {
    const s = stand(config({ help: help({ support: mail }) }), true)
    s.ctx.locale = 'ru'
    run(s)
    expect(offeredSupport()?.textContent).toBe('Написать нам')
    handle?.stop()
    document.body.replaceChildren()

    run(stand(config({ help: help({ support: { ...mail, label: {} } }) }), true))
    expect(offeredSupport()?.textContent).toBe('Contact support')
  })

  it('lists what can go along, and writes nothing to a server', () => {
    const s = stand(config({ help: help({ support: mail }) }), true)
    run(s)

    need('mascot-menu-support').click()

    expect(need('mascot-card-title').textContent).toBe('Contact support')
    expect(need('mascot-support-text').textContent).toBe('These details can go with your message:')
    const lines = Array.from(need('mascot-support-details').querySelectorAll('li')).map((line) => line.textContent)
    expect(lines).toEqual(['Screen: r/clients', 'Language: en', 'Panel version: 1.86.0'])
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('writes the mail without any of it for "Without details" (SCN-97)', () => {
    run(stand(config({ help: help({ support: mail }) }), true))
    need('mascot-menu-support').click()

    const href = need('mascot-support-plain').getAttribute('href') as string
    expect(href).toBe('mailto:support@example.test?subject=Question%20about%20the%20admin%20panel')
    expect(href).not.toMatch(/clients|1\.86|body/)
  })

  it('writes into the mail exactly the listed fields for "Attach and continue" (SCN-98)', () => {
    run(stand(config({ help: help({ support: mail }) }), true))
    need('mascot-menu-support').click()

    const href = need('mascot-support-attach').getAttribute('href') as string
    const body = decodeURIComponent(href.split('&body=')[1] as string)
    expect(body).toBe('Screen: r/clients\r\nLanguage: en\r\nPanel version: 1.86.0')
    expect(decodeURIComponent(href)).not.toMatch(/Ann Lee|admin\/r|9f3a/)
  })

  it('puts the values into the places of a link, encoded, and leaves them out for "Without details" (SCN-99)', () => {
    const link = { type: 'link', target: 'https://support.example.test/new?screen={screen}&lang={locale}', label: {} }
    const s = stand(config({ help: help({ support: link }) }), true)
    run(s)
    need('mascot-menu-support').click()

    const attach = need('mascot-support-attach') as HTMLAnchorElement
    expect(attach.getAttribute('href')).toBe('https://support.example.test/new?screen=r%2Fclients&lang=en')
    expect(attach.target).toBe('_blank')
    expect(attach.rel).toBe('noopener noreferrer')
    expect(need('mascot-support-plain').getAttribute('href')).toBe('https://support.example.test/new?screen=&lang=')
  })

  it('leaves out of the list what the page has not: no screen on the profile, no version when the server sent none', () => {
    history.pushState({}, '', '/admin/profile')
    run(stand(config({ help: help({ support: mail, version: null }) }), true))

    need('mascot-menu-support').click()

    const lines = Array.from(need('mascot-support-details').querySelectorAll('li')).map((line) => line.textContent)
    expect(lines).toEqual(['Language: en'])
  })

  it('closes with Esc and gives the focus back to the button of the character', () => {
    run(stand(config({ help: help({ support: mail }) }), true))
    need('mascot-menu-support').click()

    cardNow()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    expect(cardNow()).toBeNull()
    expect(shadow().activeElement?.getAttribute('data-testid')).toBe('mascot-menu-button')
  })
})
