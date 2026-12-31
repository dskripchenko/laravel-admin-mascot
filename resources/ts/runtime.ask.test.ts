import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start, type RuntimeHandle } from './runtime'
import { stand, type Stand } from './testkit'

const API = '/api/admin/mascot_prefs'
const HELP_API = '/api/admin/mascot_help'
const QUESTION = 'how do I add a client to Ivanov Ltd?'

function help(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { api: HELP_API, keys: ['r/clients', 'dashboard'], search: true, ask: true, support: null, version: '1.87.0', ...over }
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
    phrases: { en: {} },
    menu: { items: [], dropped: 0 },
    help: help(),
    ...over,
  }
}

const mail = { type: 'mail', target: 'support@example.test', label: { en: 'Write to us' } }

let handle: RuntimeHandle | null = null
let fetchStub: ReturnType<typeof vi.fn>

const json = (payload: unknown, status = 200): Response => new Response(JSON.stringify({ success: status < 400, payload }), { status })
/** What the question endpoint answers. */
const answers = (payload: unknown, status = 200) => vi.fn(async () => json(payload, status))

function run(s: Stand): { crashed: ReturnType<typeof vi.fn<() => void>> } {
  const host = { crashed: vi.fn<() => void>() }
  handle = start(s.ctx, s.ctx.config, host)
  return host
}

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement | null => shadow().querySelector(`[data-testid="${id}"]`)
const need = (id: string): HTMLElement => byId(id) as HTMLElement
const cardNow = (): HTMLElement | null => byId('mascot-card')
const input = (): HTMLTextAreaElement => need('mascot-ask-input') as HTMLTextAreaElement
const askOffered = (): boolean => byId('mascot-menu-ask') !== null && !(need('mascot-menu-ask') as HTMLElement).hidden

function openCard(): void {
  need('mascot-menu-ask').click()
}

function type(text: string): void {
  input().value = text
  input().dispatchEvent(new Event('input', { bubbles: true }))
}

function enter(init: KeyboardEventInit = {}): void {
  input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }))
}

/** Opens the card and sends the question. */
function ask(question = QUESTION): void {
  openCard()
  type(question)
  enter()
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 10))

function goTo(path: string, s: Stand): void {
  history.pushState({}, '', path)
  s.emit('page:enter', { kind: 'resource' })
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  history.pushState({}, '', '/admin/r/clients/9f3a-77/edit?tab=billing#top')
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

describe('the item "Ask a question" (HLP-04)', () => {
  it('is offered when the server says the person may ask', () => {
    run(stand(config(), true))
    expect(askOffered()).toBe(true)
    expect(need('mascot-menu-ask').textContent).toBe('Ask a question')
  })

  it('is not offered when the server does not say so, to a guest, or with no way to ask', () => {
    run(stand(config({ help: help({ ask: false }) }), true))
    expect(askOffered()).toBe(false)
    handle?.stop()
    document.body.replaceChildren()

    run(stand(config({ show_on_login: true }), false))
    expect(askOffered()).toBe(false)
    handle?.stop()
    document.body.replaceChildren()

    run(stand(config({ help: help({ api: null }) }), true))
    expect(askOffered()).toBe(false)
  })

  it('goes with the sign-out and comes with the config of the next person', () => {
    const s = stand(config(), true)
    run(s)
    s.signOut()
    expect(askOffered()).toBe(false)

    handle?.apply(config({ help: help({ ask: false }) }))
    expect(askOffered()).toBe(false)
    handle?.apply(config())
    s.signIn(config())
    expect(askOffered()).toBe(true)
  })

  it('opens a card with a field in focus and the note on the privacy, and asks nothing yet', () => {
    run(stand(config(), true))
    openCard()

    expect(need('mascot-card-title').textContent).toBe('Ask a question')
    expect(cardNow()?.getAttribute('aria-modal')).toBe('false')
    expect(shadow().activeElement).toBe(input())
    expect(need('mascot-ask-privacy').textContent).toContain('language model')
    expect((need('mascot-ask-send') as HTMLButtonElement).disabled).toBe(true)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('takes its words from the phrases of the server', () => {
    run(stand(config({ phrases: { en: { 'menu.ask': 'Ask the docs', 'ask.title': 'The docs know' } } }), true))
    expect(need('mascot-menu-ask').textContent).toBe('Ask the docs')
    openCard()
    expect(need('mascot-card-title').textContent).toBe('The docs know')
  })
})

describe('the question and the answer (SCN-109, SCN-117)', () => {
  it('sends the question and the key of the screen, and nothing else, and shows the answer with its sources', async () => {
    fetchStub = answers({
      answer: 'Open "Clients" and press Create.',
      sources: [
        { title: 'How to keep clients', url: '/admin/screens/wiki/clients' },
        { title: 'Hint of the screen', url: null },
      ],
    })
    vi.stubGlobal('fetch', fetchStub)
    run(stand(config(), true))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-note')).not.toBeNull())

    expect(fetchStub).toHaveBeenCalledTimes(1)
    const [url, init] = fetchStub.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${HELP_API}/ask`)
    expect(JSON.parse(init.body as string)).toEqual({ question: QUESTION, key: 'r/clients' })
    expect(need('mascot-ask-text').textContent).toBe('Open "Clients" and press Create.')
    expect(need('mascot-ask-note').textContent).toBe('A model wrote this answer. Check it against the source.')
    expect(Array.from(shadow().querySelectorAll('[data-testid="mascot-ask-source"]')).map((node) => node.textContent)).toEqual([
      'How to keep clients',
      'Hint of the screen',
    ])
    expect(need('mascot-ask-answer').getAttribute('aria-busy')).toBe('false')
    expect(cardNow()).not.toBeNull()
  })

  it('shows the wait while the answer is on its way, and sends one question at a time', async () => {
    let answer: (response: Response) => void = () => undefined
    fetchStub = vi.fn(() => new Promise<Response>((resolve) => (answer = resolve)))
    vi.stubGlobal('fetch', fetchStub)
    run(stand(config(), true))

    ask()
    enter()
    need('mascot-ask-send').click()

    expect(fetchStub).toHaveBeenCalledTimes(1)
    expect(need('mascot-ask-answer').getAttribute('aria-busy')).toBe('true')
    expect(need('mascot-ask-text').textContent).toBe('Looking for an answer...')
    expect((need('mascot-ask-send') as HTMLButtonElement).disabled).toBe(true)

    answer(json({ answer: 'Done.', sources: [] }))
    await vi.waitFor(() => expect(need('mascot-ask-answer').getAttribute('aria-busy')).toBe('false'))
    expect(need('mascot-ask-text').textContent).toBe('Done.')
    expect((need('mascot-ask-send') as HTMLButtonElement).disabled).toBe(false)
  })

  it('breaks the line with Shift+Enter and does not send a question that is too short', () => {
    run(stand(config(), true))
    openCard()
    type(QUESTION)
    enter({ shiftKey: true })
    type('ab')
    enter()
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('lets the character think with the person while the answer is awaited, and stop when it comes', async () => {
    vi.useFakeTimers()
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    run(stand(config(), true))

    ask()
    await vi.advanceTimersByTimeAsync(1300)
    expect(element()?.getAttribute('data-state')).toBe('thinking')

    answer(json({ answer: 'Done.', sources: [] }))
    await vi.advanceTimersByTimeAsync(10)
    expect(element()?.getAttribute('data-state')).toBe('idle')
  })

  it('shows an answer that carries markup and addresses as plain text', async () => {
    vi.stubGlobal(
      'fetch',
      answers({
        answer: '<img src=x onerror=alert(1)> Open https://evil.test <a href="javascript:alert(1)">here</a>',
        sources: [{ title: 'Hostile', url: 'javascript:alert(1)' }, { title: 'Good', url: '/admin/screens/wiki/clients' }],
      }),
    )
    run(stand(config(), true))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-note')).not.toBeNull())

    const answer = need('mascot-ask-answer')
    expect(answer.querySelector('img')).toBeNull()
    expect(need('mascot-ask-text').textContent).toContain('<img src=x onerror=alert(1)> Open https://evil.test')
    const links = Array.from(answer.querySelectorAll('a'))
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/admin/screens/wiki/clients'])
  })
})

describe('when there is no answer (SCN-108, SCN-113, SCN-114)', () => {
  const support = help({ support: mail })

  it('tells that the documentation has nothing, and offers the search and the support', async () => {
    vi.stubGlobal('fetch', answers({ answer: null, reason: 'no_sources' }))
    const open = vi.fn<() => void>()
    run(stand(config({ help: support }), true, { search: { open } }))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-search')).not.toBeNull())

    expect(need('mascot-ask-text').textContent).toBe('The documentation has no answer to this.')
    expect(need('mascot-ask-search').textContent).toBe('Search')
    expect(need('mascot-ask-support').textContent).toBe('Write to us')
    expect(byId('mascot-ask-note')).toBeNull()
  })

  it.each([
    ['the model is unavailable', () => answers({ answer: null, reason: 'unavailable' })],
    ['the server fails', () => answers({}, 500)],
    ['the question is switched off meanwhile', () => answers({}, 404)],
    ['the network is down', () => vi.fn(async () => Promise.reject(new TypeError('network')))],
  ])('tells one thing when %s, without the cause', async (_name, make) => {
    vi.stubGlobal('fetch', make())
    run(stand(config({ help: support }), true, { search: { open: vi.fn() } }))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-search')).not.toBeNull())

    expect(need('mascot-ask-text').textContent).toBe('Cannot answer right now.')
    expect(need('mascot-ask-answer').getAttribute('aria-busy')).toBe('false')
  })

  it('tells the limit as it is, with no way on, and lets the person try again', async () => {
    vi.stubGlobal('fetch', answers({ errorKey: 'too_many_questions' }, 429))
    run(stand(config({ help: support }), true, { search: { open: vi.fn() } }))

    ask()
    await vi.waitFor(() => expect(need('mascot-ask-text').textContent).toBe('Too many questions, try again later.'))

    expect(byId('mascot-ask-search')).toBeNull()
    expect(byId('mascot-ask-support')).toBeNull()
    expect((need('mascot-ask-send') as HTMLButtonElement).disabled).toBe(false)
  })

  it('has no search button when the core cannot open the search, and no support button when there is none', async () => {
    vi.stubGlobal('fetch', answers({ answer: null, reason: 'no_sources' }))
    run(stand(config(), true))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-text')?.textContent).toBe('The documentation has no answer to this.'))

    expect(byId('mascot-ask-search')).toBeNull()
    expect(byId('mascot-ask-support')).toBeNull()
  })

  it('opens the search of the panel from the card, and the card goes', async () => {
    vi.stubGlobal('fetch', answers({ answer: null, reason: 'no_sources' }))
    const open = vi.fn<() => void>()
    run(stand(config(), true, { search: { open } }))
    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-search')).not.toBeNull())

    need('mascot-ask-search').click()

    expect(open).toHaveBeenCalledTimes(1)
    expect(cardNow()).toBeNull()
  })

  it('opens the window of the support from the card, in place of the card of the question', async () => {
    vi.stubGlobal('fetch', answers({ answer: null, reason: 'unavailable' }))
    run(stand(config({ help: support }), true))
    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-support')).not.toBeNull())

    need('mascot-ask-support').click()

    expect(cardNow()).not.toBeNull()
    expect(byId('mascot-support-text')).not.toBeNull()
    expect(byId('mascot-ask-input')).toBeNull()
  })
})

describe('the question goes nowhere it should not (SCN-115, SCN-117)', () => {
  it('is dropped with the card: the answer that comes late does not open it again, and the field is empty next time', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    run(stand(config(), true))
    ask()

    cardNow()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(cardNow()).toBeNull()
    expect(shadow().activeElement?.getAttribute('data-testid')).toBe('mascot-menu-button')

    answer(json({ answer: 'Late.', sources: [] }))
    await settle()
    expect(cardNow()).toBeNull()

    openCard()
    expect(input().value).toBe('')
    expect(byId('mascot-ask-text')).toBeNull()
  })

  it('lets the person ask again at once after a card was closed on a question in flight', async () => {
    const fetches = [
      vi.fn(() => new Promise<Response>(() => undefined)),
      answers({ answer: 'Second.', sources: [] }),
    ]
    vi.stubGlobal('fetch', vi.fn((...args: unknown[]) => (fetches.shift() as (...a: unknown[]) => Promise<Response>)(...args)))
    run(stand(config(), true))
    ask()
    cardNow()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    ask('and another question')
    await vi.waitFor(() => expect(byId('mascot-ask-note')).not.toBeNull())

    expect(need('mascot-ask-text').textContent).toBe('Second.')
  })

  it('is dropped when the person goes to another screen, and so is the answer', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const s = stand(config(), true)
    run(s)
    ask()

    goTo('/admin/r/orders', s)
    expect(cardNow()).toBeNull()
    answer(json({ answer: 'Late.', sources: [] }))
    await settle()

    expect(cardNow()).toBeNull()
  })

  it('is dropped with the sign-out, and the next person is offered nothing of it', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const s = stand(config(), true)
    run(s)
    ask()

    s.signOut()
    answer(json({ answer: 'Late.', sources: [] }))
    await settle()

    expect(cardNow()).toBeNull()
    expect(askOffered()).toBe(false)
  })

  it('stays out of the storage, the attributes and the events', async () => {
    vi.stubGlobal('fetch', answers({ answer: 'Ivanov Ltd is a client.', sources: [{ title: 'Clients', url: '/admin/screens/wiki/clients' }] }))
    const s = stand(config(), true)
    const heard: unknown[] = []
    s.ctx.events.onAny((name, payload) => heard.push([name, payload]))
    run(s)

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-note')).not.toBeNull())

    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i) as string
        expect(`${key}=${store.getItem(key)}`).not.toMatch(/Ivanov|client/i)
      }
    }
    const attributes = [document.documentElement, ...Array.from(document.querySelectorAll('*')), ...Array.from(shadow().querySelectorAll('*'))]
      .flatMap((node) => Array.from(node.attributes))
      .map((attribute) => `${attribute.name}=${attribute.value}`)
    expect(attributes.filter((attribute) => /Ivanov/.test(attribute))).toEqual([])
    expect(JSON.stringify(heard)).not.toMatch(/Ivanov/)
  })

  it('does not take the mascot down when the answer is nonsense', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not json', { status: 200 })))
    const host = run(stand(config(), true))

    ask()
    await vi.waitFor(() => expect(byId('mascot-ask-text')?.textContent).toBe('Cannot answer right now.'))

    expect(host.crashed).not.toHaveBeenCalled()
  })
})
