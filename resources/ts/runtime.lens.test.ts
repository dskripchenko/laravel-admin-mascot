import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RequestTiming } from './contract'
import { start, type RuntimeHandle } from './runtime'
import { stand, type Stand } from './testkit'

const TIMING: RequestTiming = { total: 3900, db: 2700, dbCount: 41, http: 600 }
const LINE = 'It took 4.2 s. The server answered in 3.9 s: database 2.7 s, queries: 41, outgoing calls 600 ms'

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
    lens: true,
    thresholds: { thinking_ms: 1200, long_wait_ms: 8000, sleep_ms: 300000 },
    api: null,
    screen: null,
    phrases: { en: {} },
    menu: { items: [], dropped: 0 },
    help: { api: '/api/admin/mascot_help', keys: [], search: false, ask: true, support: null, version: null },
    ...over,
  }
}

let handle: RuntimeHandle | null = null

function run(s: Stand): ReturnType<typeof vi.fn<() => void>> {
  const crashed = vi.fn<() => void>()
  handle = start(s.ctx, s.ctx.config, { crashed })
  return crashed
}

const element = (): HTMLElement => document.querySelector('admin-mascot') as HTMLElement
const shadow = (): ShadowRoot => element().shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement | null => shadow().querySelector(`[data-testid="${id}"]`)
const said = (): string => byId('mascot-bubble-chatter')?.textContent ?? ''
const noticed = (): string => byId('mascot-bubble-notice')?.textContent ?? ''

/** A foreground request that takes this long and ends with the timing the server measured. */
async function slow(s: Stand, id: number, ms = 4200, timing: RequestTiming | undefined = TIMING, over: Record<string, unknown> = {}): Promise<void> {
  s.emit('request:start', { id, background: false })
  await vi.advanceTimersByTimeAsync(ms)
  s.emit('request:end', { id, ms, ok: true, ...(timing === undefined ? {} : { timing }), ...over })
}

beforeEach(() => {
  vi.useFakeTimers()
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })))
})

afterEach(() => {
  handle?.stop()
  handle = null
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the lens in the runtime (SCN-118)', () => {
  it('says how long it took and where the server spent its time, as an aside the screen reader skips', async () => {
    const s = stand(config(), true)
    const crashed = run(s)

    await slow(s, 1)

    expect(said()).toBe(LINE)
    expect(noticed()).toBe('')
    expect(byId('mascot-bubble')?.hasAttribute('data-visible')).toBe(true)
    expect(crashed).not.toHaveBeenCalled()
  })

  it('has no address and no name of a metric in what it says', async () => {
    const s = stand(config(), true)
    run(s)
    await slow(s, 1, 4200, { total: 3900, db: 2700 }, { url: '/api/v1/orders/42?token=abc', label: 'secret' })
    expect(said()).toBe('It took 4.2 s. The server answered in 3.9 s: database 2.7 s')
    expect(said()).not.toMatch(/api|token|secret/)
  })

  it('names only the total when the header had nothing more (SCN-120)', async () => {
    const s = stand(config(), true)
    run(s)
    await slow(s, 1, 4200, { total: 3900 })
    expect(said()).toBe('It took 4.2 s, the server answered in 3.9 s')
  })

  it('writes the numbers the way the language of the panel does (SCN-123)', async () => {
    const phrases = {
      ru: {
        'lens.line': 'Это заняло :total. Сервер ответил за :server: :parts',
        'lens.db-count': 'база данных :time, запросов: :count',
        'lens.http': 'исходящие вызовы :time',
        'lens.seconds': ':n с',
        'lens.millis': ':n мс',
      },
    }
    const s = stand(config({ phrases }), true, { locale: 'ru' })
    run(s)
    await slow(s, 1)
    expect(said()).toBe('Это заняло 4,2 с. Сервер ответил за 3,9 с: база данных 2,7 с, запросов: 41, исходящие вызовы 600 мс')
  })

  it('is silent when the server does not give the lens to this person', async () => {
    for (const over of [{ lens: false }, { lens: undefined }, { disabled_reactions: ['lens'] }]) {
      const s = stand(config(over), true)
      run(s)
      await slow(s, 1)
      expect(said()).toBe('')
      handle?.stop()
      document.body.replaceChildren()
    }
  })

  it('is silent for a fast request, one that failed, one with no timing and one that ran in the background', async () => {
    const s = stand(config(), true)
    run(s)

    await slow(s, 1, 2000)
    await slow(s, 2, 4200, TIMING, { ok: false, error: 'server' })
    await slow(s, 3, 4200, undefined)
    s.emit('request:start', { id: 4, background: true })
    await vi.advanceTimersByTimeAsync(4200)
    s.emit('request:end', { id: 4, ms: 4200, ok: true, timing: TIMING })

    expect(said()).toBe('')
  })

  it('speaks once a minute, not for every slow request', async () => {
    const s = stand(config(), true)
    run(s)

    await slow(s, 1)
    expect(said()).toBe(LINE)
    await vi.advanceTimersByTimeAsync(10_000)
    handle?.apply(config({ phrases: { en: { 'lens.short': 'second' } } }))
    await slow(s, 2, 4200, { total: 3900 })
    expect(said()).toBe(LINE)

    await vi.advanceTimersByTimeAsync(60_000)
    await slow(s, 3, 4200, { total: 3900 })
    expect(said()).toBe('second')
  })

  it('does not comment on the question to the model, nor on a slow request that ends while it is in flight (SCN-122)', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const s = stand(config(), true)
    run(s)

    byId('mascot-menu-ask')?.click()
    const field = byId('mascot-ask-input') as HTMLTextAreaElement
    field.value = 'how do I add a client?'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))

    await slow(s, 1)
    expect(said()).toBe('')

    answer(new Response(JSON.stringify({ success: true, payload: { answer: 'Done.', sources: [] } }), { status: 200 }))
    await vi.advanceTimersByTimeAsync(10)
    expect(byId('mascot-ask-text')?.textContent).toBe('Done.')
    expect(said()).toBe('')

    // After the card is closed a slow request earns its remark again.
    byId('mascot-card')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await slow(s, 2)
    expect(said()).toBe(LINE)
  })
})
