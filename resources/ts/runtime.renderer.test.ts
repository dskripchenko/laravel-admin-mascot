import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parsePack, type LoadedPack } from './pack'
import type { Renderer } from './Renderer'
import { start, type RuntimeHandle, type RuntimeOptions } from './runtime'
import { stand, stubRenderer, type Stand, type StubRenderer } from './testkit'

const PACK_URL = '/api/admin/mascot/pack/stub-pack/0123456789ab'
const MODULE = '/vendor/stub/stub.js?v=1.0.0'

const EN = {
  'grumble.wait': 'This one is slow.',
  'grumble.poke.1': 'Hey, that tickles.',
  'season.new-year.greeting': ['Happy New Year.', 'New year, same ball.'],
  'season.new-year.poke': ['Careful, the pompom.', 'Happy holidays to you too.'],
  'season.halloween.poke': ['Boo.', 'Boo again.'],
}

function config(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: true,
    corner: 'bottom-right',
    size: 'm',
    seen: ['search'],
    personality: 'lively',
    disabled_reactions: [],
    thresholds: { thinking_ms: 1200, long_wait_ms: 8000, sleep_ms: 300000 },
    phrases: { en: EN },
    menu: { items: [], dropped: 0 },
    ...over,
  }
}

/** The pack of an adapter, as the route sends it: no drawing, the data the adapter's server side made. */
function adapterPack(manifest: Record<string, unknown> = {}): LoadedPack {
  return parsePack({
    manifest: { schema: 1, id: 'stub-pack', renderer: 'stub', states: { idle: {}, thinking: {} }, ...manifest },
    data: { frames: 120 },
  })
}

const adapterConfig = (over: Record<string, unknown> = {}): Record<string, unknown> =>
  config({ pack: { id: 'stub-pack', url: PACK_URL, renderer: { id: 'stub', module: MODULE } }, ...over })

let handle: RuntimeHandle | null = null

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await Promise.resolve()
}

function launch(raw: Record<string, unknown>, options: RuntimeOptions, s: Stand = stand(raw, true)): Stand {
  handle = start(s.ctx, raw, { crashed: vi.fn() }, options)
  return s
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
})

afterEach(() => {
  handle?.stop()
  handle = null
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('a pack of an adapter renderer (PCK-13, SCN-126)', () => {
  it('loads the module the page named and draws the pack with it, and the built-in character is never made', async () => {
    const stub = stubRenderer({})
    const loadRenderer = vi.fn(async () => stub)
    const loadPack = vi.fn(async () => adapterPack())
    launch(adapterConfig(), { loadPack, loadRenderer })
    await settle()

    expect(loadRenderer).toHaveBeenCalledWith(MODULE)
    expect(loadPack).toHaveBeenCalledWith(PACK_URL)
    expect(stub.calls[0]).toEqual(['mount', 'stub-pack'])
    expect(stub.names()).toContain('play')
    expect(shadow().querySelector('[data-stub="stub-pack"]')).not.toBeNull()
    expect(shadow().querySelector('svg')).toBeNull()
  })

  it('gives the renderer the data of the pack and nothing it was not meant to see', async () => {
    const mount = vi.fn()
    const stub: Renderer = { ...stubRenderer({}), mount }
    launch(adapterConfig(), { loadPack: async () => adapterPack(), loadRenderer: async () => stub })
    await settle()
    const pack = mount.mock.calls[0]?.[1] as LoadedPack
    expect(pack.data).toEqual({ frames: 120 })
    expect(pack.svg).toBe('')
  })

  it('does not ask for the module while the pack is drawn by the built-in renderer', async () => {
    const loadRenderer = vi.fn()
    const raw = config({ pack: { id: 'stub-pack', url: PACK_URL } })
    const loadPack = vi.fn(async () =>
      parsePack({
        manifest: { schema: 1, id: 'stub-pack', renderer: 'svg', states: { idle: {} } },
        svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect class="x" width="96" height="96"/></svg>',
        css: '.x { fill: red; }',
      }),
    )
    launch(raw, { loadPack, loadRenderer })
    await settle()
    expect(loadRenderer).not.toHaveBeenCalled()
    expect(shadow().querySelector('svg .x')).not.toBeNull()
  })

  it('does not ask for the module when the built-in pack is shown', () => {
    const loadRenderer = vi.fn()
    launch(config(), { loadRenderer })
    expect(loadRenderer).not.toHaveBeenCalled()
  })
})

describe('an adapter that fails: the ball and one warning (SCN-128, SCN-131)', () => {
  const ballShown = (): boolean => shadow().querySelector('svg .eyes') !== null

  async function failing(options: RuntimeOptions, raw: Record<string, unknown> = adapterConfig()): Promise<Stand> {
    const s = launch(raw, { loadPack: async () => adapterPack(), ...options })
    await settle()
    return s
  }

  it.each([
    ['a module that is not there (404)', () => Promise.reject(new Error('Failed to fetch module (404)')), '404'],
    ['a module with a syntax error', () => Promise.reject(new SyntaxError('Unexpected token')), 'Unexpected token'],
    ['a module with no factory', () => Promise.reject(new Error('the module of the renderer has no default function')), 'no default function'],
    ['a module that does not answer in time', () => Promise.reject(new Error('the module of the renderer did not arrive in time')), 'in time'],
  ])('draws the ball for %s', async (_name, loadRenderer, reason) => {
    const s = await failing({ loadRenderer })
    expect(ballShown()).toBe(true)
    expect(s.warn).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining(reason))
  })

  it('draws the ball when the factory gives a renderer whose mount throws, and takes the failed one down', async () => {
    const stub = stubRenderer({})
    stub.mount = () => {
      throw new Error('the animation file is broken')
    }
    const s = await failing({ loadRenderer: async () => stub })
    expect(ballShown()).toBe(true)
    expect(document.querySelectorAll('admin-mascot')).toHaveLength(1)
    expect(s.warn).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('the animation file is broken'))
    expect(stub.names()).toContain('destroy')
  })

  it('draws the ball even when the failed renderer cannot leave either', async () => {
    const stub = stubRenderer({})
    stub.mount = () => {
      throw new Error('broken')
    }
    stub.destroy = () => {
      throw new Error('and cannot leave')
    }
    const s = await failing({ loadRenderer: async () => stub })
    expect(ballShown()).toBe(true)
    expect(document.querySelectorAll('admin-mascot')).toHaveLength(1)
    expect(s.warn).toHaveBeenCalledTimes(1)
  })

  it('takes the mascot down for the session, with one warning, when the renderer fails after the start (BHV-04)', async () => {
    const stub = stubRenderer({})
    const raw = adapterConfig()
    const s = stand(raw, true)
    const host = { crashed: vi.fn() }
    handle = start(s.ctx, raw, host, { loadPack: async () => adapterPack(), loadRenderer: async () => stub })
    await settle()
    expect(document.querySelectorAll('admin-mascot')).toHaveLength(1)
    stub.play = () => {
      throw new Error('the frame cannot be drawn')
    }

    s.emit('toast', { level: 'error' })

    expect(element()).toBeNull()
    expect(host.crashed).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('the frame cannot be drawn'))
  })

  it('keeps the panel working: the menu and the remarks of the ball are there', async () => {
    await failing({ loadRenderer: () => Promise.reject(new Error('404')) })
    expect(shadow().querySelector('[data-testid="mascot-menu-button"]')).not.toBeNull()
  })

  it.each([
    ['another site', 'https://evil.example/x.js'],
    ['no scheme', '//evil.example/x.js'],
    ['a script', 'javascript:alert(1)'],
  ])('does not ask for a module at %s', async (_name, module) => {
    const loadRenderer = vi.fn()
    const raw = config({ pack: { id: 'stub-pack', url: PACK_URL, renderer: { id: 'stub', module } } })
    const s = await failing({ loadRenderer }, raw)
    expect(loadRenderer).not.toHaveBeenCalled()
    expect(ballShown()).toBe(true)
    expect(s.warn).toHaveBeenCalledTimes(1)
  })

  it('draws the ball for a pack that needs what the renderer did not claim', async () => {
    const stub = stubRenderer({})
    const s = launch(adapterConfig(), {
      loadPack: async () => adapterPack({ moves: { nod: { duration: 600 } } }),
      loadRenderer: async () => stub,
    })
    await settle()
    expect(ballShown()).toBe(true)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('does not support moves'))
    expect(stub.names()).not.toContain('mount')
  })

  it('draws the ball for a pack whose renderer is not the one the page named', async () => {
    const s = await failing({ loadRenderer: async () => stubRenderer({}), loadPack: async () => adapterPack({ renderer: 'other' }) })
    expect(ballShown()).toBe(true)
    expect(s.warn).toHaveBeenCalledTimes(1)
  })
})

describe('the look of a season (R-19, SCN-136, SCN-137)', () => {
  const CHRISTMAS = new Date(2026, 11, 25, 10, 0)
  const ball = (): string | null => shadow().querySelector('svg')?.getAttribute('data-season') ?? null
  const host = (): string | null => element()?.getAttribute('data-season') ?? null

  it('is on for the ball in the window of a season, with the lively profile', () => {
    launch(config(), { today: () => CHRISTMAS })
    expect(ball()).toBe('new-year')
    expect(host()).toBe('new-year')
  })

  it.each([
    ['the calm profile', config({ personality: 'calm' })],
    ['the plain profile', config({ personality: 'plain' })],
    ['the reaction switched off', config({ disabled_reactions: ['seasons'] })],
  ])('is off for %s', (_name, raw) => {
    launch(raw, { today: () => CHRISTMAS })
    expect(ball()).toBeNull()
    expect(host()).toBeNull()
  })

  it('is off outside the windows', () => {
    launch(config(), { today: () => new Date(2026, 5, 15) })
    expect(ball()).toBeNull()
  })

  it('stays on in the quiet mode and with the animation paused', () => {
    launch(config({ quiet: true, paused: true, api: '/api/admin/mascot_prefs' }), { today: () => CHRISTMAS })
    expect(ball()).toBe('new-year')
  })

  it('shows in a language that has no festive remarks: a look has no words', () => {
    const s = stand(config(), true)
    s.ctx.locale = 'de'
    launch(config(), { today: () => CHRISTMAS }, s)
    expect(ball()).toBe('new-year')
  })

  it('is off for a pack that did not declare the season', async () => {
    const stub = stubRenderer({ seasons: true })
    launch(adapterConfig(), { today: () => CHRISTMAS, loadPack: async () => adapterPack({ seasons: ['halloween'] }), loadRenderer: async () => stub })
    await settle()
    expect(stub.names()).not.toContain('setSeason')
  })

  it('is asked of a renderer only if it claimed seasons, and then with the season', async () => {
    const claimed = stubRenderer({ seasons: true })
    launch(adapterConfig(), { today: () => CHRISTMAS, loadPack: async () => adapterPack({ seasons: ['new-year'] }), loadRenderer: async () => claimed })
    await settle()
    expect(claimed.calls).toContainEqual(['setSeason', 'new-year'])
  })

  it('is not asked of a renderer that did not claim it, though the pack declares it', async () => {
    const unclaimed: StubRenderer = stubRenderer({})
    const s = launch(adapterConfig(), {
      today: () => CHRISTMAS,
      loadPack: async () => adapterPack({ seasons: ['new-year'] }),
      loadRenderer: async () => unclaimed,
    })
    await settle()
    // A pack that declares what its renderer cannot draw is refused, with the ball in its place.
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('does not support seasons'))
  })

  describe('and the calendar', () => {
    it('is read again on a new page and when the tab comes back, and not by a timer', () => {
      let now = new Date(2026, 11, 31, 23, 50)
      const s = launch(config(), { today: () => now })
      expect(ball()).toBe('new-year')

      vi.useFakeTimers()
      now = new Date(2027, 0, 12, 9, 0)
      vi.advanceTimersByTime(2 * 24 * 60 * 60 * 1000)
      // Midnight passed with nobody doing anything: nothing changed by itself.
      expect(ball()).toBe('new-year')
      vi.useRealTimers()

      s.emit('page:enter', { kind: 'dashboard' })
      expect(ball()).toBeNull()

      now = new Date(2027, 9, 25, 9, 0)
      document.dispatchEvent(new Event('visibilitychange'))
      expect(ball()).toBe('halloween')
    })

    it('does not read it when the tab goes out of sight', () => {
      let now = new Date(2026, 11, 31, 23, 50)
      launch(config(), { today: () => now })
      now = new Date(2027, 5, 1)
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      try {
        document.dispatchEvent(new Event('visibilitychange'))
        expect(ball()).toBe('new-year')
      } finally {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
      }
    })

    it('takes the look away when a newer config switches the reaction off, and puts it back', () => {
      const s = launch(config(), { today: () => CHRISTMAS })
      expect(ball()).toBe('new-year')
      handle?.apply(config({ disabled_reactions: ['seasons'] }))
      expect(ball()).toBeNull()
      handle?.apply(config())
      expect(ball()).toBe('new-year')
      expect(s.warn).not.toHaveBeenCalled()
    })
  })
})

describe('the festive remarks (R-28, SCN-139, SCN-140, SCN-142)', () => {
  const chatter = (): string => shadow().querySelector('[data-testid="mascot-bubble-chatter"]')?.textContent ?? ''
  const notice = (): string => shadow().querySelector('[data-testid="mascot-bubble-notice"]')?.textContent ?? ''
  const click = (): void => {
    const trigger = shadow().querySelector('[data-testid="mascot-menu-button"]') as HTMLElement
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
  }

  beforeEach(() => localStorage.removeItem('admin-mascot:welcome-at:v1'))

  it('congratulates on the day itself in place of the greeting, as an aside a reader of the screen does not announce', () => {
    launch(config(), { today: () => new Date(2026, 11, 31, 10, 0), random: () => 0 })
    expect(chatter()).toBe('Happy New Year.')
    expect(notice()).toBe('')
  })

  it('greets as always on another day of the window', () => {
    launch(config(), { today: () => new Date(2026, 11, 25, 10, 0), random: () => 0 })
    expect(notice()).toBe('Hello, Ann')
  })

  it('answers a series of clicks with the festive remark in the window of a season', () => {
    launch(config(), { today: () => new Date(2026, 11, 25, 10, 0), random: () => 0 })
    click()
    click()
    click()
    expect(chatter()).toBe('Careful, the pompom.')
  })

  it('has the remarks of a pack in place of the ones of the package', () => {
    const raw = adapterConfig()
    const s = stand(raw, true)
    launch(
      raw,
      {
        today: () => new Date(2026, 11, 31, 10, 0),
        random: () => 0,
        loadPack: async () => adapterPack({ seasons: ['new-year'], phrases: { en: { 'season.new-year.greeting': 'Ahoy, new year' } } }),
        loadRenderer: async () => stubRenderer({ seasons: true }),
      },
      s,
    )
    return settle().then(() => expect(chatter()).toBe('Ahoy, new year'))
  })

  it('says nothing festive where the language has no such remarks, and the greeting stays the plain one', () => {
    const s = stand(config(), true)
    s.ctx.locale = 'de'
    launch(config({ phrases: { en: EN, de: { welcome: 'Hallo, :name' } } }), { today: () => new Date(2026, 11, 31, 10, 0) }, s)
    expect(chatter()).toBe('')
    expect(notice()).toBe('Hallo, Ann')
  })

  it('writes nothing new anywhere: no key in the storage, no cookie, and the typed words change nothing (SCN-141)', () => {
    const field = document.createElement('input')
    document.body.append(field)
    launch(config(), { today: () => new Date(2026, 11, 31, 10, 0), random: () => 0 })
    for (const word of ['Новый год', 'Хэллоуин', 'halloween']) {
      field.value = word
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
    }
    click()
    click()
    click()

    expect(chatter()).toBe('Careful, the pompom.')
    expect(Object.keys(localStorage)).toEqual(['admin-mascot:welcome-at:v1'])
    expect(sessionStorage.length).toBe(0)
    expect(document.cookie).toBe('')
  })

  it('says nothing festive with the reaction off', () => {
    launch(config({ disabled_reactions: ['seasons'] }), { today: () => new Date(2026, 11, 31, 10, 0), random: () => 0 })
    expect(notice()).toBe('Hello, Ann')
  })
})
