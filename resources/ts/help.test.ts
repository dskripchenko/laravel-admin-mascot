import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchHint,
  isExternal,
  NO_HELP,
  parseHelp,
  pointBox,
  screenKey,
  supportDetails,
  supportLabel,
  supportLinks,
  type SupportConfig,
  type SupportContext,
  type SupportLabels,
} from './help'

const BASE = 'https://panel.test/admin/'

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('parseHelp', () => {
  it('has nothing for what is not an object, and nothing for a guest', () => {
    for (const raw of [undefined, null, 'x', 42, [], true]) expect(parseHelp(raw, BASE)).toEqual(NO_HELP)
    expect(parseHelp({ api: null, keys: [], search: false, support: null, version: null }, BASE)).toEqual(NO_HELP)
  })

  it('reads what the server sends', () => {
    const help = parseHelp(
      {
        api: '/api/admin/mascot_help',
        keys: ['dashboard', 'r/clients'],
        search: true,
        support: { type: 'mail', target: 'support@example.test', label: { en: 'Write to us', ru: 'Написать нам' } },
        version: 'v1.86.0',
      },
      BASE,
    )
    expect(help).toEqual({
      api: '/api/admin/mascot_help',
      keys: ['dashboard', 'r/clients'],
      search: true,
      ask: false,
      support: { type: 'mail', target: 'support@example.test', labels: { en: 'Write to us', ru: 'Написать нам' } },
      version: 'v1.86.0',
    })
  })

  it('takes the path of the API only as a path of this site', () => {
    for (const api of ['https://evil.test/x', '//evil.test/x', 'javascript:alert(1)', '/a b', '/\\evil.test', 42]) {
      expect(parseHelp({ api }, BASE).api).toBeNull()
    }
  })

  it('keeps only keys of a screen, once each, and at most 200', () => {
    const many = Array.from({ length: 300 }, (_, i) => `r/page-${i}`)
    expect(parseHelp({ keys: ['r/clients', 'r/clients', 'r/', '../x', 'r/a b', 'other/x', 7, 'screens/mascot', 'settings/mascot', 'dashboard', 'dashboard/x'] }, BASE).keys).toEqual([
      'r/clients',
      'screens/mascot',
      'settings/mascot',
      'dashboard',
    ])
    expect(parseHelp({ keys: many }, BASE).keys).toHaveLength(200)
    expect(parseHelp({ keys: 'r/clients' }, BASE).keys).toEqual([])
  })

  it('takes ask only as a real boolean', () => {
    expect(parseHelp({ ask: true }, BASE).ask).toBe(true)
    for (const value of ['true', 1, 'yes', null, [], {}]) expect(parseHelp({ ask: value }, BASE).ask).toBe(false)
  })

  it('takes search only as a real boolean', () => {
    expect(parseHelp({ search: true }, BASE).search).toBe(true)
    for (const search of ['true', 1, null]) expect(parseHelp({ search }, BASE).search).toBe(false)
  })

  describe('the support', () => {
    const support = (over: Record<string, unknown>) => parseHelp({ support: { type: 'link', target: 'https://support.example.test/new', label: {}, ...over } }, BASE).support

    it('accepts a link to an http(s) address and an address of a mailbox', () => {
      expect(support({})).toEqual({ type: 'link', target: 'https://support.example.test/new', labels: {} })
      expect(support({ type: 'link', target: 'http://support.example.test/new?screen={screen}' })?.target).toContain('{screen}')
      expect(support({ type: 'mail', target: 'help+panel@example.test' })?.type).toBe('mail')
    })

    it.each(['javascript:alert(1)', 'data:text/html,x', '/support', '//evil.test', 'https://a b.test', 'ftp://example.test', 'mailto:a@example.test', 7])(
      'refuses %s as a link',
      (target) => {
        expect(support({ type: 'link', target })).toBeNull()
      },
    )

    it.each(['not-an-address', 'a@b', 'a@example.test?cc=x@example.test', 'a@example.test,b@example.test', 'мой@example.test', 'a b@example.test', 'mailto:a@example.test'])(
      'refuses %s as a mail address',
      (target) => {
        expect(support({ type: 'mail', target })).toBeNull()
      },
    )

    it('refuses a type it does not know and a missing one', () => {
      expect(support({ type: 'webhook' })).toBeNull()
      expect(support({ type: undefined })).toBeNull()
      expect(parseHelp({ support: 'x' }, BASE).support).toBeNull()
    })

    it('reads the labels as plain texts, trimmed and no longer than 80 characters', () => {
      const labels = support({ label: { en: '  Help  ', ru: '', de: 5, zh: 'x'.repeat(200) } })?.labels
      expect(labels).toEqual({ en: 'Help', zh: 'x'.repeat(80) })
    })
  })

  it('reads the version only as a version', () => {
    expect(parseHelp({ version: '1.86.0' }, BASE).version).toBe('1.86.0')
    expect(parseHelp({ version: 'dev-main' }, BASE).version).toBe('dev-main')
    for (const version of ['<b>1</b>', 'a b', 'x'.repeat(41), '', 7]) expect(parseHelp({ version }, BASE).version).toBeNull()
  })
})

describe('screenKey', () => {
  it.each([
    ['/admin', 'dashboard'],
    ['/admin/', 'dashboard'],
    ['/admin/r/clients', 'r/clients'],
    ['/admin/r/clients/', 'r/clients'],
    ['/admin/r/clients/create', 'r/clients'],
    ['/admin/r/clients/42', 'r/clients'],
    ['/admin/r/clients/42/edit', 'r/clients'],
    ['/admin/screens/mascot', 'screens/mascot'],
    ['/admin/settings/mascot', 'settings/mascot'],
    ['/admin/r/order_items', 'r/order_items'],
    ['/admin/r/v1.2-docs', 'r/v1.2-docs'],
  ])('reads %s as %s', (path, key) => {
    expect(screenKey(path, '/admin')).toBe(key)
  })

  it('knows the main page of a panel at the root', () => {
    expect(screenKey('/', '')).toBe('dashboard')
    expect(screenKey('/r/clients', '')).toBe('r/clients')
  })

  it.each([
    '/admin/login',
    '/admin/profile',
    '/admin/notifications',
    '/admin/forbidden',
    '/admin/forgot-password',
    '/admin/dashboard/sales',
    '/admin/r',
    '/admin/r/',
    '/admin/r/clients/42/edit/more',
    '/admin/screens/mascot/extra',
    '/admin/settings',
    '/admin/r/a%20b',
    '/admin/r/../screens',
    '/other/r/clients',
    '/administrator/r/clients',
  ])('gives no key for %s', (path) => {
    expect(screenKey(path, '/admin')).toBeNull()
  })

  it('never lets the id of a record or the query into the key', () => {
    expect(screenKey('/admin/r/clients/9f3a-77', '/admin')).toBe('r/clients')
    expect(screenKey('/admin/r/clients?q=secret', '/admin')).toBeNull()
  })
})

describe('fetchHint', () => {
  const answer = (payload: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify({ success: true, payload }), { status }))

  it('asks for the key and nothing else, with the session and the language of the panel', async () => {
    const fn = answer({ title: 'Clients', text: 'Where the clients are kept.', url: '/docs/clients', point: 'topbar-search' })
    vi.stubGlobal('fetch', fn)

    const card = await fetchHint('/api/admin/mascot_help', 'r/clients', 'ru')

    expect(card).toEqual({ title: 'Clients', text: 'Where the clients are kept.', url: '/docs/clients', point: 'topbar-search' })
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/admin/mascot_help/hint?key=r%2Fclients')
    expect(init).toMatchObject({
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Admin-Locale': 'ru' },
    })
    expect(init.method).toBeUndefined()
    expect(init.body).toBeUndefined()
  })

  it('answers null for a refusal, a failure and an answer that is not a card', async () => {
    for (const fn of [
      answer({ message: 'x' }, 404),
      answer({ title: '', text: 'x' }),
      answer({ text: 'no title' }),
      answer('x'),
      vi.fn(async () => new Response('not json', { status: 200 })),
      vi.fn(async () => {
        throw new Error('offline')
      }),
    ]) {
      vi.stubGlobal('fetch', fn)
      expect(await fetchHint('/api/admin/mascot_help', 'r/clients', 'en')).toBeNull()
    }
  })

  it('refuses an address that is not a path or an http(s) address, and a point that is not a test id', async () => {
    vi.stubGlobal('fetch', answer({ title: 'T', text: 'x', url: 'javascript:alert(1)', point: 'a > b' }))
    expect(await fetchHint('/api', 'dashboard', 'en')).toEqual({ title: 'T', text: 'x', url: null, point: null })

    vi.stubGlobal('fetch', answer({ title: 'T', text: 'x', url: 'https://docs.example.test/a', point: 5 }))
    expect(await fetchHint('/api', 'dashboard', 'en')).toMatchObject({ url: 'https://docs.example.test/a', point: null })
  })

  it('keeps the card inside the limits of the server even if the answer is not', async () => {
    vi.stubGlobal('fetch', answer({ title: 'T'.repeat(200), text: 'x'.repeat(900) }))
    const card = await fetchHint('/api', 'dashboard', 'en')
    expect(card?.title).toHaveLength(80)
    expect(card?.text).toHaveLength(280)
  })
})

describe('pointBox', () => {
  const stand = (testId: string, rect: Partial<DOMRect> = { left: 10, top: 20, width: 100, height: 30 }, style = ''): HTMLElement => {
    const node = document.createElement('div')
    node.setAttribute('data-testid', testId)
    if (style !== '') node.setAttribute('style', style)
    const full = { right: (rect.left ?? 0) + (rect.width ?? 0), bottom: (rect.top ?? 0) + (rect.height ?? 0), ...rect }
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(full as DOMRect)
    document.body.append(node)
    return node
  }

  it('finds a visible element by its test id', () => {
    stand('topbar-search')
    expect(pointBox('topbar-search')).toEqual({ left: 10, top: 20, width: 100, height: 30 })
  })

  it('finds nothing for a missing element, a hidden one, an empty one and one out of the window', () => {
    expect(pointBox('missing-element')).toBeNull()
    stand('hidden-one', { left: 10, top: 20, width: 100, height: 30 }, 'visibility: hidden')
    expect(pointBox('hidden-one')).toBeNull()
    stand('empty-one', { left: 10, top: 20, width: 0, height: 0 })
    expect(pointBox('empty-one')).toBeNull()
    stand('below-the-fold', { left: 10, top: window.innerHeight + 50, width: 100, height: 30 })
    expect(pointBox('below-the-fold')).toBeNull()
    stand('left-of-the-window', { left: -300, top: 20, width: 100, height: 30 })
    expect(pointBox('left-of-the-window')).toBeNull()
  })

  it('takes the first of several that can be seen', () => {
    stand('row', { left: 1, top: 1, width: 0, height: 0 })
    stand('row', { left: 5, top: 6, width: 7, height: 8 })
    stand('row', { left: 50, top: 60, width: 70, height: 80 })
    expect(pointBox('row')).toEqual({ left: 5, top: 6, width: 7, height: 8 })
  })

  it('does not take a selector for a test id', () => {
    stand('a')
    const query = vi.spyOn(document, 'querySelectorAll')
    for (const id of ['a"], body, ["x', 'a > b', '*', '', 'A', 'a b', 'x'.repeat(65)]) expect(pointBox(id)).toBeNull()
    expect(query).not.toHaveBeenCalled()
  })
})

describe('the support', () => {
  const labels: SupportLabels = { screen: 'Screen', language: 'Language', version: 'Panel version', subject: 'Question about the admin panel' }
  const context: SupportContext = { screen: 'r/clients', locale: 'ru', version: '1.86.0' }
  const mail: SupportConfig = { type: 'mail', target: 'support@example.test', labels: {} }

  it('lists the fields that can go, and leaves out what the page does not have', () => {
    expect(supportDetails(context, labels)).toEqual([
      { label: 'Screen', value: 'r/clients' },
      { label: 'Language', value: 'ru' },
      { label: 'Panel version', value: '1.86.0' },
    ])
    expect(supportDetails({ screen: null, locale: 'en', version: null }, labels)).toEqual([{ label: 'Language', value: 'en' }])
  })

  it('writes a mail with a subject only, or with exactly the listed fields in the body', () => {
    const links = supportLinks(mail, context, labels)
    expect(links).toEqual({
      attach: `mailto:support@example.test?subject=${encodeURIComponent('Question about the admin panel')}&body=${encodeURIComponent('Screen: r/clients\r\nLanguage: ru\r\nPanel version: 1.86.0')}`,
      plain: `mailto:support@example.test?subject=${encodeURIComponent('Question about the admin panel')}`,
      external: false,
    })
    expect(links?.plain).not.toMatch(/r%2Fclients|1\.86|body/)
  })

  it('puts the context into the places of a link, encoded, and leaves them empty without consent', () => {
    const support: SupportConfig = { type: 'link', target: 'https://support.example.test/new?screen={screen}&lang={locale}&v={version}', labels: {} }
    expect(supportLinks(support, { screen: 'r/clients', locale: 'zh-CN', version: 'dev-main' }, labels)).toEqual({
      attach: 'https://support.example.test/new?screen=r%2Fclients&lang=zh-CN&v=dev-main',
      plain: 'https://support.example.test/new?screen=&lang=&v=',
      external: true,
    })
  })

  it('sends nothing with a link that has no places for it', () => {
    const support: SupportConfig = { type: 'link', target: 'https://support.example.test/new', labels: {} }
    expect(supportLinks(support, context, labels)).toEqual({ attach: support.target, plain: support.target, external: true })
  })

  it('cannot be made to carry markup or another address by a value', () => {
    const support: SupportConfig = { type: 'link', target: 'https://support.example.test/?x={screen}', labels: {} }
    const links = supportLinks(support, { screen: 'r/a&b=<script>', locale: 'en', version: null }, labels)
    expect(links?.attach).toBe('https://support.example.test/?x=r%2Fa%26b%3D%3Cscript%3E')
  })

  it('gives no links when the address does not come out as one', () => {
    const support: SupportConfig = { type: 'link', target: 'https://{screen}', labels: {} }
    expect(supportLinks(support, { screen: null, locale: 'en', version: null }, labels)).toBeNull()
  })

  it('takes the label of the item in the language of the panel, then English, then the mascot\'s own', () => {
    const support: SupportConfig = { type: 'mail', target: 'support@example.test', labels: { en: 'Write to us', ru: 'Написать нам' } }
    expect(supportLabel(support, 'ru', 'Contact support')).toBe('Написать нам')
    expect(supportLabel(support, 'ru-RU', 'Contact support')).toBe('Написать нам')
    expect(supportLabel(support, 'de', 'Contact support')).toBe('Write to us')
    expect(supportLabel({ ...support, labels: {} }, 'de', 'Support kontaktieren')).toBe('Support kontaktieren')
  })
})

describe('isExternal', () => {
  it('tells a page of the panel from another site', () => {
    expect(isExternal('/admin/screens/wiki')).toBe(false)
    expect(isExternal(`${location.origin}/docs`)).toBe(false)
    expect(isExternal('https://docs.example.test/a')).toBe(true)
  })
})
