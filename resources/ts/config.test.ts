import { describe, expect, it } from 'vitest'
import { parseConfig } from './config'
import { DEFAULT_CONFIG, PROFILES } from './Director'
import { NO_HELP } from './help'

describe('parseConfig', () => {
  it('falls back to defaults for anything that is not an object', () => {
    for (const raw of [undefined, null, 'x', 42, [], true]) {
      const config = parseConfig(raw, 'https://panel.test/admin/')
      expect(config.menu).toEqual({ items: [], dropped: 0 })
      expect(config.help).toEqual(NO_HELP)
      expect(config.corner).toBe('bottom-right')
      expect(config.size).toBe('m')
      expect(config.showOnLogin).toBe(false)
      expect(config.quiet).toBe(false)
      expect(config.phrases).toEqual({})
      expect(config.director).toEqual(DEFAULT_CONFIG)
    }
  })

  it('reads what the server sends', () => {
    const config = parseConfig({
      corner: 'top-left',
      size: 'l',
      show_on_login: true,
      quiet: true,
      thresholds: { thinking_ms: 500, long_wait_ms: 3000, sleep_ms: 60000 },
    })
    expect(config).toMatchObject({ corner: 'top-left', size: 'l', showOnLogin: true, quiet: true })
    expect(config.director).toMatchObject({ thinkingMs: 500, longWaitMs: 3000, sleepMs: 60000 })
  })

  it('ignores a corner or size it does not know', () => {
    const config = parseConfig({ corner: 'middle', size: 'xl' })
    expect(config.corner).toBe('bottom-right')
    expect(config.size).toBe('m')
  })

  it('takes show_on_login and quiet only as real booleans', () => {
    const config = parseConfig({ show_on_login: 'true', quiet: 1 })
    expect(config.showOnLogin).toBe(false)
    expect(config.quiet).toBe(false)
  })

  it('rejects thresholds that are not positive numbers', () => {
    const config = parseConfig({ thresholds: { thinking_ms: 0, long_wait_ms: -5, sleep_ms: '300' } })
    expect(config.director.thinkingMs).toBe(DEFAULT_CONFIG.thinkingMs)
    expect(config.director.longWaitMs).toBe(DEFAULT_CONFIG.longWaitMs)
    expect(config.director.sleepMs).toBe(DEFAULT_CONFIG.sleepMs)
  })

  it('reads the project items of the menu, checked', () => {
    const config = parseConfig(
      {
        menu: {
          items: [
            { id: 'docs', label: { en: 'Docs' }, kind: 'link', url: '/docs' },
            { id: 'bad', label: { en: 'Bad' }, kind: 'link', url: 'javascript:alert(1)' },
          ],
          dropped: 1,
        },
      },
      'https://panel.test/admin/',
    )
    expect(config.menu.items.map((item) => item.id)).toEqual(['docs'])
    expect(config.menu.dropped).toBe(1)
  })

  it('keeps only string phrases', () => {
    const config = parseConfig({ phrases: { en: { welcome: 'Hi', error: 7, danger: null }, ru: 'bad' } })
    expect(config.phrases['en']).toEqual({ welcome: 'Hi' })
    expect(config.phrases['ru']).toEqual({})
  })
})

describe('parseConfig, the pack', () => {
  const url = '/api/admin/mascot/pack/forest/0123456789ab'

  it('is the built-in pack unless the server names another and says where to fetch it', () => {
    expect(parseConfig({}).pack).toEqual({ id: 'ball', url: null, renderer: null })
    expect(parseConfig({ pack: { id: 'ball' } }).pack).toEqual({ id: 'ball', url: null, renderer: null })
    expect(parseConfig({ pack: { id: 'forest', url } }).pack).toEqual({ id: 'forest', url, renderer: null })
  })

  it('names the renderer of an adapter and its module, as a path of the site', () => {
    const module = '/vendor/admin-mascot-lottie/lottie.js?v=0.1.0'
    expect(parseConfig({ pack: { id: 'forest', url, renderer: { id: 'lottie', module } } }).pack).toEqual({
      id: 'forest',
      url,
      renderer: { id: 'lottie', module },
    })
  })

  it('treats the renderer svg, or none, as the built-in one', () => {
    expect(parseConfig({ pack: { id: 'forest', url, renderer: { id: 'svg', module: null } } }).pack.renderer).toBeNull()
    expect(parseConfig({ pack: { id: 'forest', url, renderer: 'lottie' } }).pack.renderer).toBeNull()
    expect(parseConfig({ pack: { id: 'forest', url, renderer: { id: '../x', module: '/a.js' } } }).pack.renderer).toBeNull()
  })

  it.each([
    ['another site', 'https://evil.example/x.js'],
    ['no scheme', '//evil.example/x.js'],
    ['a script', 'javascript:alert(1)'],
    ['nothing', null],
  ])('keeps no module from %s', (_name, module) => {
    expect(parseConfig({ pack: { id: 'forest', url, renderer: { id: 'lottie', module } } }).pack.renderer).toEqual({ id: 'lottie', module: null })
  })

  it.each([
    ['no address', { id: 'forest' }],
    ['an id that is not one', { id: '../forest', url }],
    ['an address of another site', { id: 'forest', url: 'https://evil.test/pack' }],
    ['an address without the site root', { id: 'forest', url: '//evil.test/pack' }],
    ['a script address', { id: 'forest', url: 'javascript:alert(1)' }],
    ['not an object', 'forest'],
  ])('keeps the built-in pack for %s', (_name, pack) => {
    expect(parseConfig({ pack }).pack).toEqual({ id: 'ball', url: null, renderer: null })
  })

  it('does not ask the built-in pack for an address', () => {
    expect(parseConfig({ pack: { id: 'ball', url } }).pack).toEqual({ id: 'ball', url: null, renderer: null })
  })
})

describe('parseConfig, the personal part', () => {
  it('reads the effective values of the person', () => {
    const config = parseConfig({
      enabled: true,
      quiet: true,
      quiet_forced: true,
      paused: true,
      locked: false,
      api: '/api/admin/mascot_prefs',
      screen: 'mascot',
      seen: ['search'],
      disabled_reactions: ['thinking', 'welcome'],
    })
    expect(config).toMatchObject({
      enabled: true,
      quiet: true,
      quietForced: true,
      paused: true,
      locked: false,
      api: '/api/admin/mascot_prefs',
      screen: 'mascot',
      seen: ['search'],
    })
    // In the order of the catalogue, once each.
    expect(config.director.disabled).toEqual(['welcome', 'thinking'])
  })

  it('holds back what it cannot trust', () => {
    const config = parseConfig({
      enabled: 'yes',
      api: 'https://evil.test/prefs',
      screen: '../etc',
      seen: ['search', 'nope', 7],
      disabled_reactions: ['nope', 3, 'error', 'error'],
    })
    expect(config.enabled).toBe(false)
    expect(config.api).toBeNull()
    expect(config.screen).toBeNull()
    expect(config.seen).toEqual(['search'])
    expect(config.director.disabled).toEqual(['error'])
  })

  it('says the lines of the companion signals only when the server turns them on', () => {
    expect(parseConfig({}).director.signalPhrases).toBe(false)
    expect(parseConfig({ signal_phrases: 'yes' }).director.signalPhrases).toBe(false)
    expect(parseConfig({ signal_phrases: true }).director.signalPhrases).toBe(true)
  })

  it('takes no api from a locked panel, whatever it says', () => {
    expect(parseConfig({ locked: true, api: '/api/admin/mascot_prefs' }).api).toBeNull()
  })

  it('refuses an api path that leaves the site', () => {
    for (const api of ['//evil.test/x', '/\\evil.test', 'prefs', '/a b']) {
      expect(parseConfig({ api }).api, api).toBeNull()
    }
  })

  it('reads nothing as on: a config without the key is not enabled', () => {
    expect(parseConfig({}).enabled).toBe(false)
  })
})

describe('parseConfig, the character', () => {
  it('reads the profile of the person, and feeds it to the Director', () => {
    for (const profile of PROFILES) {
      const config = parseConfig({ personality: profile })
      expect(config.personality).toBe(profile)
      expect(config.director.profile).toBe(profile)
    }
  })

  it('takes the plain profile for anything it does not know or does not get', () => {
    for (const raw of [{}, { personality: 'grumpy' }, { personality: 3 }, { personality: null }, { personality: ['lively'] }]) {
      expect(parseConfig(raw).personality).toBe('plain')
      expect(parseConfig(raw).director.profile).toBe('plain')
    }
  })

  it('keeps a list of variants, and only the texts in it', () => {
    const config = parseConfig({ phrases: { en: { welcome: ['One', '', 7, 'Two', null], error: 'Oops' } } })
    expect(config.phrases['en']).toEqual({ welcome: ['One', 'Two'], error: 'Oops' })
  })

  it('drops a phrase that has no text left', () => {
    const config = parseConfig({ phrases: { en: { welcome: [], 'long-wait': ['', 3], error: '', danger: {} } } })
    expect(config.phrases['en']).toEqual({})
  })

  it('reads the help the server sends, checked again in the browser', () => {
    const config = parseConfig(
      {
        help: {
          api: '/api/admin/mascot_help',
          keys: ['r/clients', 'javascript:x'],
          search: true,
          support: { type: 'link', target: 'https://support.example.test/new', label: { en: 'Support' } },
          version: '1.86.0',
        },
      },
      'https://panel.test/admin/',
    )
    expect(config.help).toEqual({
      api: '/api/admin/mascot_help',
      keys: ['r/clients'],
      search: true,
      ask: false,
      support: { type: 'link', target: 'https://support.example.test/new', labels: { en: 'Support' } },
      version: '1.86.0',
    })
  })

  it('reads the address of the notes and whether a reminder waits, and nothing of any note', () => {
    const config = parseConfig({ notes: { api: '/api/admin/mascot_notes', pending: true, title: 'Secret' } }, 'https://panel.test/admin/')
    expect(config.notes).toEqual({ api: '/api/admin/mascot_notes', pending: true })
    expect(parseConfig({ notes: { api: '/api/admin/mascot_notes', pending: 'yes' } }, 'https://panel.test/admin/').notes).toEqual({
      api: '/api/admin/mascot_notes',
      pending: false,
    })
  })

  it('has no notes when the page names none, or a way off the site', () => {
    expect(parseConfig({}).notes).toBeNull()
    expect(parseConfig({ notes: null }).notes).toBeNull()
    for (const api of ['https://evil.test/notes', '//evil.test/notes', 'javascript:x', 7, '']) {
      expect(parseConfig({ notes: { api, pending: true } }, 'https://panel.test/admin/').notes).toBeNull()
    }
  })

  it('takes no help from a help that points off the site', () => {
    expect(parseConfig({ help: { api: 'https://evil.test/hint', keys: ['r/clients'] } }, 'https://panel.test/admin/').help.api).toBeNull()
  })
})
