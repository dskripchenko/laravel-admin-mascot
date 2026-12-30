import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ballPack, parsePack, type LoadedPack } from './pack'
import { start, type RuntimeHandle } from './runtime'
import { stand } from './testkit'

const FOREST = '/api/admin/mascot/pack/forest/0123456789ab'
const OCEAN = '/api/admin/mascot/pack/ocean/ba9876543210'

function config(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: true,
    corner: 'bottom-right',
    size: 'm',
    seen: ['search'],
    thresholds: { thinking_ms: 1200, long_wait_ms: 8000, sleep_ms: 300000 },
    phrases: { en: {} },
    menu: { items: [], dropped: 0 },
    ...over,
  }
}

/** A pack as the route sends it: a drawing with a class of its own to tell it from the ball. */
function pack(id: string, manifest: Record<string, unknown> = {}): LoadedPack {
  return parsePack({
    manifest: { schema: 1, id, renderer: 'svg', states: { idle: {}, thinking: {} }, ...manifest },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect class="${id}-body" width="96" height="96"/></svg>`,
    css: `.${id}-body { fill: red; }`,
  })
}

/** A pack that arrives when the test says so. */
function late<T>(): { promise: Promise<T>; resolve(value: T): void; reject(error: Error): void } {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((ok, no) => {
    resolve = ok
    reject = no
  })
  return { promise, resolve, reject }
}

let handle: RuntimeHandle | null = null

const element = (): HTMLElement | null => document.querySelector('admin-mascot')
const shadow = (): ShadowRoot => (element() as HTMLElement).shadowRoot as ShadowRoot
/** What is drawn: the name of the first class inside the SVG. */
const drawn = (): string | null => shadow().querySelector('svg [class]')?.getAttribute('class') ?? null
const settle = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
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
  vi.restoreAllMocks()
})

describe('the built-in pack', () => {
  it('is drawn at once and asks nobody for anything', () => {
    const loadPack = vi.fn()
    handle = start(stand(config(), true).ctx, config(), { crashed: vi.fn() }, { loadPack })
    expect(element()).not.toBeNull()
    expect(loadPack).not.toHaveBeenCalled()
  })
})

describe('a pack from the server', () => {
  it('is fetched from the address of the config, and the character appears when it has come', async () => {
    const arrival = late<LoadedPack>()
    const loadPack = vi.fn(() => arrival.promise)
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    handle = start(stand(raw, true).ctx, raw, { crashed: vi.fn() }, { loadPack })

    expect(loadPack).toHaveBeenCalledWith(FOREST)
    expect(element()).toBeNull()

    arrival.resolve(pack('forest'))
    await settle()
    expect(drawn()).toBe('forest-body')
    expect(element()?.getAttribute('data-testid')).toBe('mascot')
  })

  it('does not start the mascot before then: the first greeting waits for the character', async () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    const arrival = late<LoadedPack>()
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    const s = stand(raw, true)
    handle = start(s.ctx, raw, { crashed: vi.fn() }, { loadPack: () => arrival.promise })
    expect(s.anySize()).toBe(0)

    arrival.resolve(pack('forest'))
    await settle()
    expect(s.anySize()).toBe(1)
    expect(shadow().querySelector('[data-testid="mascot-bubble"]')?.textContent).toBe('Hello, Ann')
  })

  it('shows the built-in character and says why when the pack cannot be had', async () => {
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    const s = stand(raw, true)
    handle = start(s.ctx, raw, { crashed: vi.fn() }, { loadPack: () => Promise.reject(new Error('the server answered 404')) })
    await settle()

    expect(drawn()).not.toBe('forest-body')
    expect(shadow().querySelector('svg .eyes')).not.toBeNull()
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('the server answered 404'))
  })

  it('draws nothing for a mascot that was stopped before the pack came', async () => {
    const arrival = late<LoadedPack>()
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    const s = stand(raw, true)
    handle = start(s.ctx, raw, { crashed: vi.fn() }, { loadPack: () => arrival.promise })
    handle.stop()

    arrival.resolve(pack('forest'))
    await settle()
    expect(element()).toBeNull()
    expect(s.anySize()).toBe(0)
  })

  it('speaks with the words of the pack, in the language where it has them', async () => {
    localStorage.removeItem('admin-mascot:welcome-at:v1')
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    handle = start(stand(raw, true).ctx, raw, { crashed: vi.fn() }, {
      loadPack: async () => pack('forest', { phrases: { en: { welcome: 'Rustle, :name' } } }),
    })
    await settle()

    expect(shadow().querySelector('[data-testid="mascot-bubble"]')?.textContent).toBe('Rustle, Ann')
  })
})

describe('a change of the pack while the panel is open', () => {
  it('swaps the character when the administrator saves another pack', async () => {
    const loadPack = vi.fn(async (url: string) => pack(url === FOREST ? 'forest' : 'ocean'))
    const s = stand(config(), true)
    handle = start(s.ctx, config(), { crashed: vi.fn() }, { loadPack })
    expect(shadow().querySelector('svg .eyes')).not.toBeNull()

    handle.apply(config({ pack: { id: 'forest', url: FOREST } }), true)
    await settle()
    expect(drawn()).toBe('forest-body')
    expect(document.querySelectorAll('admin-mascot')).toHaveLength(1)

    handle.apply(config({ pack: { id: 'ocean', url: OCEAN } }), true)
    await settle()
    expect(drawn()).toBe('ocean-body')

    handle.apply(config(), true)
    expect(shadow().querySelector('svg .eyes')).not.toBeNull()
    expect(loadPack).toHaveBeenCalledTimes(2)
  })

  it('does not fetch the pack again for a config that still names it', async () => {
    const loadPack = vi.fn(async () => pack('forest'))
    const raw = config({ pack: { id: 'forest', url: FOREST } })
    handle = start(stand(raw, true).ctx, raw, { crashed: vi.fn() }, { loadPack })
    await settle()

    handle.apply(raw)
    handle.apply(config({ pack: { id: 'forest', url: FOREST }, corner: 'top-left' }))
    await settle()
    expect(loadPack).toHaveBeenCalledTimes(1)
    expect(element()?.getAttribute('data-corner')).toBe('top-left')
  })

  it('takes the last choice when the answers come in the wrong order', async () => {
    const forest = late<LoadedPack>()
    const ocean = late<LoadedPack>()
    const loadPack = vi.fn((url: string) => (url === FOREST ? forest.promise : ocean.promise))
    handle = start(stand(config(), true).ctx, config(), { crashed: vi.fn() }, { loadPack })

    handle.apply(config({ pack: { id: 'forest', url: FOREST } }))
    handle.apply(config({ pack: { id: 'ocean', url: OCEAN } }))
    ocean.resolve(pack('ocean'))
    await settle()
    forest.resolve(pack('forest'))
    await settle()

    expect(drawn()).toBe('ocean-body')
  })

  describe('the words of the pack', () => {
    const said = (): string => shadow().querySelector('[data-testid="mascot-bubble"]')?.textContent ?? ''
    const withWords = (): { s: ReturnType<typeof stand>; run(): Promise<void> } => {
      const raw = config({ pack: { id: 'forest', url: FOREST } })
      const s = stand(raw, true)
      return {
        s,
        run: async () => {
          handle = start(s.ctx, raw, { crashed: vi.fn() }, {
            loadPack: async () => pack('forest', { phrases: { en: { danger: 'Careful, branch' } } }),
          })
          await settle()
        },
      }
    }

    it('are said while the pack is drawn', async () => {
      const { s, run } = withWords()
      await run()
      s.emit('confirm:open', { destructive: true })
      expect(said()).toBe('Careful, branch')
    })

    it('are gone with the pack: the package\'s own words are said again', async () => {
      const { s, run } = withWords()
      await run()
      handle?.apply(config())
      s.emit('confirm:open', { destructive: true })
      expect(said()).toBe('Check once more before you confirm')
    })
  })
})

describe('the packs the runtime carries', () => {
  it('has the ball for the fallback', () => {
    expect(ballPack.manifest.id).toBe('ball')
  })
})
