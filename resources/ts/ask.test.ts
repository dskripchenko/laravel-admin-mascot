import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QUESTION_MAX, QUESTION_MIN, sendQuestion } from './ask'
import { buildAsk, type AskForm, type AskView } from './askCard'

const API = '/api/admin/mascot_help'

function reply(status: number, body: unknown): ReturnType<typeof vi.fn> {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

const ask = (question = 'how do I add a client?', key: string | null = 'r/clients') =>
  sendQuestion(API, question, key, 'en', new AbortController().signal)

afterEach(() => {
  vi.unstubAllGlobals()
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  document.body.replaceChildren()
})

describe('sendQuestion', () => {
  beforeEach(() => {
    history.pushState({}, '', '/admin/r/clients')
  })

  it('posts the question and the key, and nothing else, with the session and the language', async () => {
    document.cookie = 'XSRF-TOKEN=abc%3D'
    const fetchStub = reply(200, { payload: { answer: 'Click Create.', sources: [] } })
    vi.stubGlobal('fetch', fetchStub)

    await ask()

    expect(fetchStub).toHaveBeenCalledTimes(1)
    const [url, init] = fetchStub.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API}/ask`)
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('same-origin')
    expect(JSON.parse(init.body as string)).toEqual({ question: 'how do I add a client?', key: 'r/clients' })
    expect(init.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-Admin-Locale': 'en',
      'X-XSRF-TOKEN': 'abc=',
    })
  })

  it('leaves the key out on a page that has none', async () => {
    const fetchStub = reply(200, { payload: { answer: 'x', sources: [] } })
    vi.stubGlobal('fetch', fetchStub)
    await ask('where is the profile?', null)
    expect(JSON.parse((fetchStub.mock.calls[0] as [string, RequestInit])[1].body as string)).toEqual({ question: 'where is the profile?' })
  })

  it('gives the answer as text and the sources with checked addresses', async () => {
    vi.stubGlobal(
      'fetch',
      reply(200, {
        payload: {
          answer: '  Open "Clients" and press Create.  ',
          sources: [
            { title: 'How to keep clients', url: '/admin/screens/wiki/clients' },
            { title: 'Outside', url: 'https://docs.example.test/clients' },
            { title: 'Hostile', url: 'javascript:alert(1)' },
            { title: 'No address', url: null },
            { title: '   ', url: '/x' },
            { url: '/y' },
            'nonsense',
          ],
        },
      }),
    )

    expect(await ask()).toEqual({
      kind: 'answer',
      answer: 'Open "Clients" and press Create.',
      sources: [
        { title: 'How to keep clients', href: '/admin/screens/wiki/clients', external: false },
        { title: 'Outside', href: 'https://docs.example.test/clients', external: true },
        { title: 'Hostile', href: null, external: false },
        { title: 'No address', href: null, external: false },
      ],
    })
  })

  it('cuts a long answer and a long title, and keeps at most six sources', async () => {
    const sources = Array.from({ length: 9 }, (_, i) => ({ title: `Page ${i}${'x'.repeat(300)}`, url: `/p/${i}` }))
    vi.stubGlobal('fetch', reply(200, { payload: { answer: 'a'.repeat(5000), sources } }))
    const result = await ask()
    if (result.kind !== 'answer') throw new Error('no answer')
    expect(result.answer).toHaveLength(2000)
    expect(result.sources).toHaveLength(6)
    expect(result.sources[0]?.title).toHaveLength(120)
  })

  it('tells that the documentation has nothing, and every other lack of an answer as unavailable', async () => {
    vi.stubGlobal('fetch', reply(200, { payload: { answer: null, reason: 'no_sources' } }))
    expect(await ask()).toEqual({ kind: 'none' })
    vi.stubGlobal('fetch', reply(200, { payload: { answer: null, reason: 'unavailable' } }))
    expect(await ask()).toEqual({ kind: 'unavailable' })
    vi.stubGlobal('fetch', reply(200, { payload: { answer: '   ', reason: 'whatever' } }))
    expect(await ask()).toEqual({ kind: 'unavailable' })
    vi.stubGlobal('fetch', reply(200, { payload: {} }))
    expect(await ask()).toEqual({ kind: 'unavailable' })
  })

  it('tells the limit as a limit, and every failure as unavailable, never as its cause', async () => {
    vi.stubGlobal('fetch', reply(429, { errorKey: 'too_many_questions' }))
    expect(await ask()).toEqual({ kind: 'limit' })
    for (const status of [401, 403, 404, 419, 422, 500, 503]) {
      vi.stubGlobal('fetch', reply(status, { message: 'secret detail' }))
      expect(await ask()).toEqual({ kind: 'unavailable' })
    }
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 200 })))
    expect(await ask()).toEqual({ kind: 'unavailable' })
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('network'))))
    expect(await ask()).toEqual({ kind: 'unavailable' })
  })

  it('gives the signal to the request, so that a question can be taken back', async () => {
    const controller = new AbortController()
    const fetchStub = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
        }),
    )
    vi.stubGlobal('fetch', fetchStub)
    const pending = sendQuestion(API, 'how?', null, 'en', controller.signal)
    controller.abort()
    expect(await pending).toEqual({ kind: 'unavailable' })
  })

  it('uses the same bounds as the server', () => {
    expect([QUESTION_MIN, QUESTION_MAX]).toEqual([3, 500])
  })
})

describe('the form of the question', () => {
  let onSend: ReturnType<typeof vi.fn<(question: string) => void>>
  let action: ReturnType<typeof vi.fn<(id: string) => void>>
  let form: AskForm
  let input: HTMLTextAreaElement
  let host: HTMLElement

  beforeEach(() => {
    onSend = vi.fn<(question: string) => void>()
    action = vi.fn<(id: string) => void>()
    form = buildAsk(
      { label: 'Your question', placeholder: 'For example', send: 'Send', privacy: 'Do not type personal data.', onSend },
      {
        link: (href, label, testId, external) => {
          const link = document.createElement('a')
          link.href = href
          link.textContent = label
          link.setAttribute('data-testid', testId)
          if (external) link.target = '_blank'
          return link
        },
        safe: (fn) => fn,
        action,
      },
    )
    host = document.createElement('div')
    host.append(...form.nodes, form.send)
    document.body.append(host)
    input = host.querySelector('textarea') as HTMLTextAreaElement
  })

  const id = (testId: string): HTMLElement => host.querySelector(`[data-testid="${testId}"]`) as HTMLElement
  const type = (text: string): void => {
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const press = (init: KeyboardEventInit): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
    input.dispatchEvent(event)
    return event
  }

  it('has a field with a name, a limit and the note on the privacy that the field is described by', () => {
    const label = host.querySelector('label') as HTMLLabelElement
    expect(label.htmlFor).toBe(input.id)
    expect(label.textContent).toBe('Your question')
    expect(input.maxLength).toBe(500)
    expect(input.getAttribute('data-testid')).toBe('mascot-ask-input')
    expect(id('mascot-ask-privacy').id).toBe(input.getAttribute('aria-describedby'))
    expect(id('mascot-ask-privacy').textContent).toBe('Do not type personal data.')
  })

  it('announces the answer politely and is not busy at first', () => {
    expect(id('mascot-ask-answer').getAttribute('aria-live')).toBe('polite')
    expect(id('mascot-ask-answer').getAttribute('aria-busy')).toBe('false')
  })

  it('lets the person send from three characters, not counting the spaces around', () => {
    expect(form.send.disabled).toBe(true)
    type('ab')
    expect(form.send.disabled).toBe(true)
    type('  ab  ')
    expect(form.send.disabled).toBe(true)
    type(' abc ')
    expect(form.send.disabled).toBe(false)
  })

  it('sends the trimmed question with Enter, once, and breaks the line with Shift+Enter', () => {
    type('  how do I add a client?  ')
    expect(press({ key: 'Enter', shiftKey: true }).defaultPrevented).toBe(false)
    expect(onSend).not.toHaveBeenCalled()

    expect(press({ key: 'Enter' }).defaultPrevented).toBe(true)
    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith('how do I add a client?')
  })

  it('does not send an Enter that confirms a composition, a question that is too short, or another key', () => {
    type('how do I')
    press({ key: 'Enter', isComposing: true })
    press({ key: 'a' })
    type('ab')
    press({ key: 'Enter' })
    expect(onSend).not.toHaveBeenCalled()
  })

  it('sends with the button too', () => {
    type('how do I add a client?')
    form.send.click()
    expect(onSend).toHaveBeenCalledWith('how do I add a client?')
  })

  it('does not send a second question while the first is waited for', () => {
    type('how do I add a client?')
    form.show({ kind: 'busy', text: 'Looking for an answer...' })
    expect(id('mascot-ask-answer').getAttribute('aria-busy')).toBe('true')
    expect(id('mascot-ask-text').textContent).toBe('Looking for an answer...')
    expect(form.send.disabled).toBe(true)
    press({ key: 'Enter' })
    form.send.click()
    expect(onSend).not.toHaveBeenCalled()

    form.show({ kind: 'failure', text: 'Cannot answer right now.', actions: [] })
    expect(id('mascot-ask-answer').getAttribute('aria-busy')).toBe('false')
    expect(form.send.disabled).toBe(false)
  })

  it('shows an answer as text only, with the note and the sources', () => {
    const view: AskView = {
      kind: 'answer',
      text: '<img src=x onerror=alert(1)> Open https://evil.test',
      note: 'A model wrote this answer.',
      sourcesLabel: 'Sources',
      sources: [
        { title: 'Clients', href: '/admin/screens/wiki/clients', external: false },
        { title: 'No address', href: null, external: false },
      ],
    }
    form.show(view)

    const answer = id('mascot-ask-answer')
    expect(answer.querySelector('img')).toBeNull()
    expect(answer.querySelector('script')).toBeNull()
    expect(id('mascot-ask-text').textContent).toBe(view.kind === 'answer' ? view.text : '')
    expect(id('mascot-ask-note').textContent).toBe('A model wrote this answer.')
    const sources = Array.from(answer.querySelectorAll('[data-testid="mascot-ask-source"]'))
    expect(sources.map((node) => node.textContent)).toEqual(['Clients', 'No address'])
    expect(sources[0]?.querySelector('a')?.getAttribute('href')).toBe('/admin/screens/wiki/clients')
    expect(sources[1]?.querySelector('a')).toBeNull()
    // Only the links of the sources are links: the address in the text of the answer is not.
    expect(answer.querySelectorAll('a')).toHaveLength(1)
  })

  it('has no list of sources for an answer that has none', () => {
    form.show({ kind: 'answer', text: 'Yes.', note: 'note', sourcesLabel: 'Sources', sources: [] })
    expect(host.querySelector('[data-testid="mascot-ask-sources-label"]')).toBeNull()
    expect(host.querySelector('[data-testid="mascot-ask-source"]')).toBeNull()
  })

  it('offers the ways on of a failure, and takes each one to the action', () => {
    form.show({
      kind: 'failure',
      text: 'The documentation has no answer to this.',
      actions: [
        { id: 'search', label: 'Search' },
        { id: 'support', label: 'Contact support' },
      ],
    })
    expect(id('mascot-ask-search').textContent).toBe('Search')
    id('mascot-ask-support').click()
    id('mascot-ask-search').click()
    expect(action.mock.calls).toEqual([['support'], ['search']])
  })

  it('replaces what was shown before, and never leaves the text of the question in an attribute', () => {
    type('my secret question about Ivan Ivanov')
    form.show({ kind: 'busy', text: 'Looking...' })
    form.show({ kind: 'answer', text: 'First', note: 'n', sourcesLabel: 's', sources: [{ title: 'T', href: null, external: false }] })
    form.show({ kind: 'failure', text: 'Second', actions: [] })
    expect(host.querySelectorAll('[data-testid="mascot-ask-text"]')).toHaveLength(1)
    expect(host.querySelector('[data-testid="mascot-ask-note"]')).toBeNull()

    for (const node of Array.from(host.querySelectorAll('*'))) {
      for (const attribute of Array.from(node.attributes)) expect(attribute.value).not.toContain('secret')
    }
  })

  it('takes the focus into the field', () => {
    form.focus()
    expect(document.activeElement).toBe(input)
  })
})
