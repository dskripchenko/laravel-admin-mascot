import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FrontendPlugin } from './contract'
import { makePlugin, pluginName, runtimeUrl } from './loader'
import type { RuntimeHandle, RuntimeHost } from './runtime'
import { stand, type Stand } from './testkit'

const API = '/api/admin/mascot_prefs'
const NOW = new Date(2026, 11, 29, 10, 30, 0).getTime()

function config(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: true,
    show_on_login: false,
    hidden_until: null,
    quiet: false,
    paused: false,
    seen: [],
    api: API,
    screen: 'mascot',
    menu: { items: [{ id: 'docs' }], dropped: 0 },
    ...over,
  }
}

interface Rig {
  s: Stand
  load: ReturnType<typeof vi.fn>
  start: ReturnType<typeof vi.fn>
  handle: { stop: ReturnType<typeof vi.fn>; apply: ReturnType<typeof vi.fn> }
  host: () => RuntimeHost
  stop: () => void
}

let teardown: (() => void) | void
let wide: { set(value: boolean): void; listeners(): number }

function stubWide(initial: boolean): void {
  let matches = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matches
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }))
  wide = {
    set(value) {
      matches = value
      for (const listener of [...listeners]) listener()
    },
    listeners: () => listeners.size,
  }
}

/** Installs the loader on a stand-in panel and lets the idle callback and the load run. */
async function install(raw: unknown, authenticated = true, load?: ReturnType<typeof vi.fn>): Promise<Rig> {
  const s = stand(raw, authenticated)
  const handle = { stop: vi.fn(), apply: vi.fn() }
  const start = vi.fn((_ctx: unknown, _raw: unknown, _host: RuntimeHost): RuntimeHandle => handle)
  const loaded = load ?? vi.fn(async () => ({ start }))
  const plugin = makePlugin(loaded as never, 'mascot')
  teardown = plugin.install(s.ctx)
  await vi.advanceTimersByTimeAsync(250)
  return {
    s,
    load: loaded,
    start,
    handle,
    host: () => start.mock.calls.at(-1)?.[2] as RuntimeHost,
    stop: () => {
      if (typeof teardown === 'function') teardown()
      teardown = undefined
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
  vi.stubGlobal('requestIdleCallback', undefined)
  stubWide(true)
  history.pushState({}, '', '/admin')
})

afterEach(() => {
  if (typeof teardown === 'function') teardown()
  teardown = undefined
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('when the runtime is fetched', () => {
  it('fetches it and starts it for a signed-in person on a wide screen', async () => {
    const r = await install(config())
    expect(r.load).toHaveBeenCalledTimes(1)
    expect(r.start).toHaveBeenCalledTimes(1)
    expect(r.start.mock.calls[0]?.[0]).toBe(r.s.ctx)
    expect(r.start.mock.calls[0]?.[1]).toMatchObject({ enabled: true, api: API, menu: { items: [{ id: 'docs' }] } })
  })

  it('does not fetch it before the browser is idle', async () => {
    const s = stand(config(), true)
    const load = vi.fn(async () => ({ start: vi.fn() }))
    teardown = makePlugin(load as never, 'mascot').install(s.ctx)
    await vi.advanceTimersByTimeAsync(100)
    expect(load).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(150)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('uses the idle callback when the browser has one', async () => {
    const ric = vi.fn((run: () => void) => setTimeout(run, 50) as unknown as number)
    vi.stubGlobal('requestIdleCallback', ric)
    vi.stubGlobal('cancelIdleCallback', (id: number) => clearTimeout(id))
    const r = await install(config())
    expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: 2000 })
    expect(r.load).toHaveBeenCalledTimes(1)
  })

  it('cancels the idle callback when the panel tears it down first', async () => {
    const cancel = vi.fn((id: number) => clearTimeout(id))
    vi.stubGlobal('requestIdleCallback', (run: () => void) => setTimeout(run, 50) as unknown as number)
    vi.stubGlobal('cancelIdleCallback', cancel)
    const s = stand(config(), true)
    const load = vi.fn(async () => ({ start: vi.fn() }))
    const stop = makePlugin(load as never, 'mascot').install(s.ctx) as () => void

    stop()
    teardown = undefined
    await vi.advanceTimersByTimeAsync(500)

    expect(cancel).toHaveBeenCalledTimes(1)
    expect(load).not.toHaveBeenCalled()
  })

  it('does not fetch it when the mascot is off', async () => {
    const r = await install(config({ enabled: false }))
    expect(r.load).not.toHaveBeenCalled()
  })

  it('does not fetch it on a narrow screen, and does when the screen grows', async () => {
    stubWide(false)
    const r = await install(config())
    expect(r.load).not.toHaveBeenCalled()

    wide.set(true)
    await vi.advanceTimersByTimeAsync(250)
    expect(r.start).toHaveBeenCalledTimes(1)
  })

  it('does not fetch it for a guest, unless the panel shows it on the login page', async () => {
    expect((await install(config({ api: null }), false)).load).not.toHaveBeenCalled()
    teardown?.()
    expect((await install(config({ show_on_login: true, api: null }), false)).load).toHaveBeenCalledTimes(1)
  })

  it('takes the runtime down on a narrow screen and brings it back, without fetching twice', async () => {
    const r = await install(config())
    wide.set(false)
    expect(r.handle.stop).toHaveBeenCalledTimes(1)

    wide.set(true)
    expect(r.start).toHaveBeenCalledTimes(2)
    expect(r.load).toHaveBeenCalledTimes(1)
  })

  it('does not try again when the runtime cannot be fetched, and says so once', async () => {
    const load = vi.fn(async () => {
      throw new Error('Failed to fetch dynamically imported module')
    })
    const r = await install(config(), true, load)

    expect(r.s.warn).toHaveBeenCalledWith('The mascot could not be loaded: Failed to fetch dynamically imported module')
    r.s.emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    await vi.advanceTimersByTimeAsync(1000)
    expect(load).toHaveBeenCalledTimes(1)
    expect(r.s.warn).toHaveBeenCalledTimes(1)
  })

  it('names a rejection that is not an Error', async () => {
    const r = await install(config(), true, vi.fn(() => Promise.reject('offline')))
    expect(r.s.warn).toHaveBeenCalledWith('The mascot could not be loaded: offline')
  })

  it('gives up for good when the runtime throws while starting', async () => {
    const s = stand(config(), true)
    const load = vi.fn(async () => ({
      start: () => {
        throw new Error('bad start')
      },
    }))
    teardown = makePlugin(load as never, 'mascot').install(s.ctx)
    await vi.advanceTimersByTimeAsync(250)

    expect(s.warn).toHaveBeenCalledWith('The mascot stopped after an error: bad start')
    s.emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    expect(s.warn).toHaveBeenCalledTimes(1)
  })

  it('stays down for the session once the runtime reports a failure', async () => {
    const r = await install(config())
    r.host().crashed()
    expect(r.handle.stop).toHaveBeenCalledTimes(1)

    r.s.emit('config:change')
    wide.set(false)
    wide.set(true)
    expect(r.start).toHaveBeenCalledTimes(1)
  })
})

describe('do not disturb', () => {
  it('waits for the moment the server says, then starts', async () => {
    const r = await install(config({ hidden_until: NOW + 60_000 }))
    expect(r.load).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(59_000)
    expect(r.load).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1_300)
    expect(r.start).toHaveBeenCalledTimes(1)
  })

  it('starts at once when the moment has passed', async () => {
    const r = await install(config({ hidden_until: NOW - 1 }))
    expect(r.start).toHaveBeenCalledTimes(1)
  })

  it('does not wake at once for a moment further away than a timer can wait', async () => {
    const r = await install(config({ hidden_until: NOW + 3 * 2 ** 31 }))
    await vi.advanceTimersByTimeAsync(5000)
    expect(r.load).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(1)
  })

  it('leaves a running runtime to its own do-not-disturb: the loader is not asked to stop it', async () => {
    const r = await install(config())
    expect(r.host()).toEqual({ crashed: expect.any(Function) })
    await vi.advanceTimersByTimeAsync(3_600_000)
    expect(r.handle.stop).not.toHaveBeenCalled()
    expect(r.start).toHaveBeenCalledTimes(1)
  })
})

describe('the panel signs a person in and out', () => {
  it('stops for a guest after a sign-out', async () => {
    const r = await install(config())
    r.s.signOut()
    expect(r.handle.stop).toHaveBeenCalledTimes(1)
  })

  it('goes on for a guest on the login page, with nothing of the last person', async () => {
    const r = await install(config({ show_on_login: true, hidden_until: NOW + 1000, paused: true, seen: ['search'] }))
    // The do-not-disturb of the last person ends the run; the next config shows nothing of it.
    await vi.advanceTimersByTimeAsync(1500)
    r.handle.apply.mockClear()

    r.s.signOut()
    expect(r.handle.apply).toHaveBeenCalledTimes(1)
    expect(r.handle.apply.mock.calls[0]?.[0]).toMatchObject({ api: null, screen: null, menu: null, help: null, notes: null, hidden_until: null, paused: false, seen: [] })
  })

  it('starts after a sign-in that brings a config with the mascot on', async () => {
    const r = await install(config({ enabled: true, api: null }), false)
    expect(r.load).not.toHaveBeenCalled()

    r.s.signIn(config())
    await vi.advanceTimersByTimeAsync(250)
    expect(r.start).toHaveBeenCalledTimes(1)
    expect(r.start.mock.calls[0]?.[1]).toMatchObject({ api: API })
  })

  it('hands a newer config to the runtime that is already running', async () => {
    const r = await install(config())
    r.s.ctx.config = config({ corner: 'top-left' })
    r.s.emit('config:change')
    expect(r.handle.apply).toHaveBeenCalledWith(expect.objectContaining({ corner: 'top-left' }), false)
  })

  it('stops when the new config switches the mascot off', async () => {
    const r = await install(config())
    r.s.ctx.config = config({ enabled: false })
    r.s.emit('config:change')
    expect(r.handle.stop).toHaveBeenCalledTimes(1)
  })

  it('reads anything that is not an object as an empty config', async () => {
    for (const odd of [null, undefined, 'x', [], 3]) {
      const r = await install(odd)
      expect(r.load, String(odd)).not.toHaveBeenCalled()
      teardown?.()
    }
  })
})

describe('the personal screen is open', () => {
  const prefsAnswer = (prefs: Record<string, unknown>): ReturnType<typeof vi.fn> =>
    vi.fn(async () => new Response(JSON.stringify({ success: true, payload: { prefs } }), { status: 200 }))
  const end = { id: 1, ms: 5, ok: true }

  beforeEach(() => history.pushState({}, '', '/admin/screens/mascot'))

  it('reads the settings again after a request, and applies them without a reload', async () => {
    const fetchMock = prefsAnswer({ quiet: true, corner: 'top-left' })
    vi.stubGlobal('fetch', fetchMock)
    const r = await install(config())

    r.s.emit('request:end', end)
    expect(fetchMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(450)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }]
    expect(url).toBe(`${API}/show`)
    expect(init.credentials).toBe('same-origin')
    expect(init.headers).toMatchObject({ Accept: 'application/json', 'X-Admin-Locale': 'en' })
    // The settings change what they hold; what only the panel's config carries stays.
    expect(r.handle.apply).toHaveBeenCalledWith(
      expect.objectContaining({ quiet: true, corner: 'top-left', api: API, screen: 'mascot', menu: { items: [{ id: 'docs' }], dropped: 0 } }),
      true,
    )
  })

  it('reads them once for a burst of requests', async () => {
    const fetchMock = prefsAnswer({})
    vi.stubGlobal('fetch', fetchMock)
    const r = await install(config())

    for (let i = 0; i < 4; i++) {
      r.s.emit('request:end', end)
      await vi.advanceTimersByTimeAsync(100)
    }
    await vi.advanceTimersByTimeAsync(500)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('goes when the person switches the mascot off there, and comes back when they switch it on', async () => {
    vi.stubGlobal('fetch', prefsAnswer({ enabled: false }))
    const r = await install(config())
    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)
    expect(r.handle.stop).toHaveBeenCalledTimes(1)

    vi.stubGlobal('fetch', prefsAnswer({ enabled: true }))
    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)
    await vi.advanceTimersByTimeAsync(0)
    expect(r.start).toHaveBeenCalledTimes(2)
  })

  it('tells the runtime that the settings were just read, so that a do not disturb the server no longer holds ends', async () => {
    vi.stubGlobal('fetch', prefsAnswer({ hidden_until: null }))
    const r = await install(config())

    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)

    expect(r.handle.apply).toHaveBeenCalledWith(expect.objectContaining({ hidden_until: null }), true)
    expect(r.handle.stop).not.toHaveBeenCalled()
  })

  it('takes the runtime down for a do not disturb the settings now hold, and brings it back when it is over', async () => {
    vi.stubGlobal('fetch', prefsAnswer({ hidden_until: NOW + 3_600_000 }))
    const r = await install(config())

    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)
    expect(r.handle.stop).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(3_598_000)
    expect(r.start).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(r.start).toHaveBeenCalledTimes(2)
  })

  it('does nothing for a failed request, a page that is not the screen, or a guest', async () => {
    const fetchMock = prefsAnswer({})
    vi.stubGlobal('fetch', fetchMock)
    const r = await install(config())

    r.s.emit('request:end', { ...end, ok: false, error: 'server' })
    history.pushState({}, '', '/admin/screens/other')
    r.s.emit('request:end', end)
    history.pushState({}, '', '/admin/screens/mascot')
    r.s.signOut()
    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(1000)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('finds the screen with a slash at the end of the address', async () => {
    const fetchMock = prefsAnswer({})
    vi.stubGlobal('fetch', fetchMock)
    const r = await install(config())
    history.pushState({}, '', '/admin/screens/mascot/')
    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not call an address that is not a path of the site', async () => {
    const fetchMock = prefsAnswer({})
    vi.stubGlobal('fetch', fetchMock)
    for (const api of ['https://evil.test/x', '//evil.test/x', '/\\evil.test', 'prefs', null, 7]) {
      const r = await install(config({ api }))
      r.s.emit('request:end', end)
      await vi.advanceTimersByTimeAsync(450)
      teardown?.()
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('keeps the config it has when the answer is bad, refused or never comes', async () => {
    const r = await install(config())
    for (const answer of [
      vi.fn(async () => new Response('{}', { status: 403 })),
      vi.fn(async () => new Response('<html>', { status: 200 })),
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    ]) {
      vi.stubGlobal('fetch', answer)
      r.s.emit('request:end', end)
      await vi.advanceTimersByTimeAsync(450)
    }
    expect(r.handle.apply).not.toHaveBeenCalled()
    expect(r.handle.stop).not.toHaveBeenCalled()
  })

  it('drops an answer that arrives after the panel tore the plugin down', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const r = await install(config())
    r.s.emit('request:end', end)
    await vi.advanceTimersByTimeAsync(450)

    r.stop()
    answer(new Response(JSON.stringify({ payload: { prefs: { enabled: true } } }), { status: 200 }))
    await vi.advanceTimersByTimeAsync(0)

    expect(r.handle.apply).not.toHaveBeenCalled()
  })
})

describe('the end', () => {
  it('lets go of every subscription, timer and runtime', async () => {
    const r = await install(config({ hidden_until: NOW + 60_000 }))
    r.s.emit('request:end', { id: 1, ms: 5, ok: true })
    expect(wide.listeners()).toBe(1)

    r.stop()

    expect(r.s.size('auth:change')).toBe(0)
    expect(r.s.size('config:change')).toBe(0)
    expect(r.s.size('request:end')).toBe(0)
    expect(wide.listeners()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops the runtime that is running', async () => {
    const r = await install(config())
    r.stop()
    expect(r.handle.stop).toHaveBeenCalledTimes(1)
  })

  it('does nothing for events that come late', async () => {
    const r = await install(config())
    r.stop()
    r.s.emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    wide.set(false)
    expect(r.handle.stop).toHaveBeenCalledTimes(1)
  })

  it('cancels a refresh that was waiting for its turn', async () => {
    history.pushState({}, '', '/admin/screens/mascot')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const r = await install(config())
    r.s.emit('request:end', { id: 1, ms: 5, ok: true })
    r.stop()
    await vi.advanceTimersByTimeAsync(1000)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('the name and the addresses', () => {
  it('has the plugin name and the API major the panel checks', () => {
    const plugin: FrontendPlugin = makePlugin(async () => ({ start: vi.fn() }) as never, 'mascot-client')
    expect(plugin).toMatchObject({ name: 'mascot-client', api: 1 })
  })

  it('takes the plugin name from the address of the script, when it is a name of ours', () => {
    const base = 'https://panel.test/vendor/admin-mascot/mascot.js'
    expect(pluginName(`${base}?v=1&plugin=mascot-client`)).toBe('mascot-client')
    expect(pluginName(`${base}?v=1`)).toBe('mascot')
    for (const bad of ['evil', 'mascot-', 'Mascot-x', 'mascot x', 'mascot-<b>', '', `mascot-${'a'.repeat(70)}`]) {
      expect(pluginName(`${base}?plugin=${encodeURIComponent(bad)}`), bad).toBe('mascot')
    }
    expect(pluginName('not a url')).toBe('mascot')
  })

  it('looks for the runtime next to the loader, with the same query', () => {
    expect(runtimeUrl('https://panel.test/vendor/admin-mascot/mascot.js?v=12&plugin=mascot-client')).toBe(
      'https://panel.test/vendor/admin-mascot/mascot-runtime.js?v=12&plugin=mascot-client',
    )
    expect(runtimeUrl('https://panel.test/a/mascot.js')).toBe('https://panel.test/a/mascot-runtime.js')
  })

  it('registers itself with the panel when the script runs', async () => {
    vi.resetModules()
    window.__ADMIN_PLUGINS__ = []
    await import('./loader')
    const queue = window.__ADMIN_PLUGINS__ as FrontendPlugin[]
    expect(queue).toHaveLength(1)
    expect(queue[0]).toMatchObject({ name: 'mascot', api: 1 })
    window.__ADMIN_PLUGINS__ = undefined
  })
})
