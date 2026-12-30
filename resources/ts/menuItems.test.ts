import { describe, expect, it } from 'vitest'
import { parseMenu, pickLabel, resolveItems, safeUrl, sitePath } from './menuItems'

const BASE = 'https://panel.test/admin/'

const link = (over: Record<string, unknown> = {}) => ({
  id: 'docs',
  label: { en: 'Documentation', ru: 'Документация' },
  kind: 'link',
  url: '/docs',
  ...over,
})
const event = (over: Record<string, unknown> = {}) => ({ id: 'report', label: { en: 'Report' }, kind: 'event', ...over })

describe('safeUrl', () => {
  it('accepts an absolute path and an http(s) address as written', () => {
    expect(safeUrl('/docs?a=1#x', BASE)).toBe('/docs?a=1#x')
    expect(safeUrl('https://example.com/a', BASE)).toBe('https://example.com/a')
    expect(safeUrl('http://example.com', BASE)).toBe('http://example.com')
  })

  it('refuses scripts, data URLs, protocol-relative and relative addresses', () => {
    for (const bad of [
      'javascript:alert(1)',
      ' javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>1</script>',
      'vbscript:x',
      '//evil.example/x',
      'docs/page',
      './docs',
      '?q=1',
      '#top',
      '',
      '/with space',
      'https://exa mple.com',
    ]) {
      expect(safeUrl(bad, BASE), bad).toBeNull()
    }
  })

  it('refuses a control character smuggled into the scheme', () => {
    expect(safeUrl('java\tscript:alert(1)', BASE)).toBeNull()
    expect(safeUrl('java\nscript:alert(1)', BASE)).toBeNull()
  })
})

describe('parseMenu', () => {
  it('returns nothing for anything that is not the expected shape', () => {
    for (const raw of [undefined, null, 'x', 42, [], { items: 'x' }, { items: {} }]) {
      expect(parseMenu(raw, BASE)).toEqual({ items: [], dropped: 0 })
    }
  })

  it('reads a link and an event item', () => {
    const menu = parseMenu({ items: [link({ new_tab: true }), event()], dropped: 2 }, BASE)
    expect(menu.dropped).toBe(2)
    expect(menu.items).toEqual([
      { id: 'docs', labels: { en: 'Documentation', ru: 'Документация' }, kind: 'link', url: '/docs', newTab: true },
      { id: 'report', labels: { en: 'Report' }, kind: 'event', url: null, newTab: false },
    ])
  })

  it('takes new_tab only as a real boolean and only for a link', () => {
    const menu = parseMenu({ items: [link({ new_tab: 'yes' }), event({ new_tab: true })] }, BASE)
    expect(menu.items.map((item) => item.newTab)).toEqual([false, false])
  })

  it('drops an item with a bad id, no label, an unknown kind or an unsafe address', () => {
    const menu = parseMenu(
      {
        items: [
          link({ id: 'Bad Id' }),
          link({ id: '' }),
          link({ id: 'a'.repeat(49) }),
          link({ id: 'nolabel', label: {} }),
          link({ id: 'blank', label: { en: '   ' } }),
          link({ id: 'nostring', label: { en: 7 } }),
          link({ id: 'kind', kind: 'script' }),
          link({ id: 'js', url: 'javascript:alert(1)' }),
          link({ id: 'nourl', url: undefined }),
          'string',
          null,
          event({ id: 'fine' }),
        ],
      },
      BASE,
    )
    expect(menu.items.map((item) => item.id)).toEqual(['fine'])
  })

  it('keeps the first of two items with the same id', () => {
    const menu = parseMenu({ items: [link(), link({ url: '/other' })] }, BASE)
    expect(menu.items).toHaveLength(1)
    expect(menu.items[0]?.url).toBe('/docs')
  })

  it('keeps only the texts of a label and ignores a bad dropped count', () => {
    const menu = parseMenu({ items: [event({ label: { en: 'Report', ru: 5, de: '' } })], dropped: -3 }, BASE)
    expect(menu.items[0]?.labels).toEqual({ en: 'Report' })
    expect(menu.dropped).toBe(0)
    expect(parseMenu({ items: [], dropped: 1.5 }, BASE).dropped).toBe(0)
  })
})

describe('pickLabel', () => {
  const labels = { en: 'Docs', ru: 'Документация', 'pt-BR': 'Documentos' }

  it('picks the panel language, then its base language, then English', () => {
    expect(pickLabel(labels, 'ru', 'x')).toBe('Документация')
    expect(pickLabel(labels, 'ru-RU', 'x')).toBe('Документация')
    expect(pickLabel(labels, 'pt-BR', 'x')).toBe('Documentos')
    expect(pickLabel(labels, 'de', 'x')).toBe('Docs')
  })

  it('falls back to any text, then to the id', () => {
    expect(pickLabel({ ru: 'Документация' }, 'de', 'docs')).toBe('Документация')
    expect(pickLabel({}, 'en', 'docs')).toBe('docs')
  })
})

describe('resolveItems', () => {
  it('draws the label in the current language and keeps the action', () => {
    const { items } = parseMenu({ items: [link({ new_tab: true }), event()] }, BASE)
    expect(resolveItems(items, 'ru')).toEqual([
      { id: 'docs', label: 'Документация', kind: 'link', href: '/docs', newTab: true },
      { id: 'report', label: 'Report', kind: 'event', href: null, newTab: false },
    ])
  })
})

describe('safeUrl, the cases of a hostile address', () => {
  it('refuses a backslash, which a browser reads as a slash', () => {
    for (const bad of ['/\\evil.test', '/\\/evil.test', '\\\\evil.test', '/docs\\page', 'https://example.com\\@evil.test']) {
      expect(safeUrl(bad, BASE), bad).toBeNull()
    }
  })

  it('refuses control characters anywhere', () => {
    for (const bad of ['/docs\n', '/do\tcs', '/docs\u0000', '/docs\u007f', '\n/docs']) {
      expect(safeUrl(bad, BASE), JSON.stringify(bad)).toBeNull()
    }
  })

  it('keeps a path on the site of the panel', () => {
    expect(safeUrl('/a/b', 'https://panel.test/admin/')).toBe('/a/b')
  })
})

describe('sitePath', () => {
  it('accepts a path of this site only', () => {
    expect(sitePath('/api/admin/mascot/me/prefs', BASE)).toBe('/api/admin/mascot/me/prefs')
    for (const bad of [null, undefined, 3, '', 'https://example.com/x', '//evil.test/x', '/\\evil.test', 'prefs', '/a b']) {
      expect(sitePath(bad, BASE), String(bad)).toBeNull()
    }
  })
})
