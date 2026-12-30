import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start, type RuntimeHandle } from './runtime'
import { stand, type Stand } from './testkit'

const API = '/api/admin/mascot/me/prefs'

/** The remarks the package ships in a language: one text each, so that a test knows what it reads. */
const EN = {
  'grumble.wait': 'This one is slow.',
  'grumble.wait-long': 'This is a long one.',
  'grumble.relief': 'There it is.',
  'grumble.wake': 'Oh, you are back.',
  'grumble.poke.1': 'Hey, that tickles.',
  'grumble.poke.2': 'Okay, okay, I am awake.',
  'grumble.poke.3': 'There is a menu for that.',
  'grumble.quiet': 'Quiet mode. Not a word.',
}
const RU = { 'grumble.wait': 'Медленно.', 'grumble.poke.1': 'Ой, щекотно.' }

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
    personality: 'lively',
    phrases: { en: EN, ru: RU },
    menu: { items: [], dropped: 0 },
    ...over,
  }
}

let handle: RuntimeHandle | null = null

function run(s: Stand, raw: unknown): RuntimeHandle {
  handle = start(s.ctx, raw, { crashed: vi.fn() })
  return handle
}

const element = (): HTMLElement => document.querySelector('admin-mascot') as HTMLElement
const shadow = (): ShadowRoot => element().shadowRoot as ShadowRoot
const byId = (id: string): HTMLElement => shadow().querySelector(`[data-testid="${id}"]`) as HTMLElement
const svg = (): SVGSVGElement => shadow().querySelector('svg') as SVGSVGElement
const move = (): string | null => svg().getAttribute('data-move')
const chatter = (): string => byId('mascot-bubble-chatter').textContent ?? ''
const notice = (): string => byId('mascot-bubble-notice').textContent ?? ''
const modifiers = (): string[] => (element().getAttribute('data-modifiers') ?? '').split(' ').filter(Boolean)
const menuShut = (): boolean => (shadow().querySelector('.menu') as HTMLElement).hidden
const click = (): void => {
  byId('mascot-menu-button').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
}
const slow = (s: Stand): void => s.emit('request:start', { id: 1, background: false })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30, 10, 0, 0) })
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => globalThis.setTimeout(() => cb(0), 0) as unknown as number
  globalThis.cancelAnimationFrame = (id: number) => globalThis.clearTimeout(id)
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })))
  // Welcomed a minute ago: no welcome in the way.
  localStorage.setItem('admin-mascot:welcome-at:v1', String(Date.now() - 60_000))
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
})

afterEach(() => {
  handle?.stop()
  handle = null
  document.body.replaceChildren()
  Reflect.deleteProperty(document, 'hidden')
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the plain profile', () => {
  it('lives as the first release did: no idle life, no pose, no remark of the character', async () => {
    const raw = config({ personality: 'plain' })
    const s = stand(raw, true)
    run(s, raw)
    expect(modifiers()).not.toContain('life')

    slow(s)
    await vi.advanceTimersByTimeAsync(70_000)
    expect(move()).toBeNull()
    expect(chatter()).toBe('')
    expect(notice()).not.toBe('')
  })

  it('is what a config without a profile means', () => {
    const raw = config()
    delete raw['personality']
    run(stand(raw, true), raw)
    expect(modifiers()).not.toContain('life')
  })

  it('says the first variant of a phrase, as the first release said its only one, and the other profiles pick', async () => {
    const book = { en: { 'long-wait': ['First', 'Second'] } }
    for (const [personality, said] of [['plain', 'First'], ['calm', 'Second']] as const) {
      const raw = config({ personality, phrases: book })
      vi.spyOn(Math, 'random').mockReturnValue(0.99)
      const s = stand(raw, true)
      const h = run(s, raw)
      slow(s)
      await vi.advanceTimersByTimeAsync(8100)
      expect(notice(), personality).toBe(said)
      h.stop()
      document.body.replaceChildren()
    }
  })
})

describe('the calm profile', () => {
  it('lets the character live in its idle time and yawns before it falls asleep', async () => {
    const raw = config({ personality: 'calm' })
    run(stand(raw, true), raw)
    expect(modifiers()).toContain('life')

    await vi.advanceTimersByTimeAsync(298_600)
    expect(move()).toBe('yawn')
    await vi.advanceTimersByTimeAsync(1700)
    expect(move()).toBeNull()
    expect(element().getAttribute('data-state')).toBe('sleep')
  })

  it('stretches when a key wakes it, and says nothing', async () => {
    const raw = config({ personality: 'calm' })
    run(stand(raw, true), raw)
    await vi.advanceTimersByTimeAsync(20 * 60_000)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(move()).toBe('stretch')
    expect(chatter()).toBe('')
  })

  it('does not grumble in a long wait, and does not answer clicks', async () => {
    const raw = config({ personality: 'calm' })
    const s = stand(raw, true)
    run(s, raw)
    slow(s)
    await vi.advanceTimersByTimeAsync(70_000)
    expect(chatter()).toBe('')
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('')
    expect(menuShut()).toBe(false)
  })

  it('puts the idle life out of step by the numbers it draws', () => {
    const raw = config({ personality: 'calm' })
    run(stand(raw, true), raw)
    expect(svg().style.getPropertyValue('--life-a')).toBe('30.0')
    expect(svg().style.getPropertyValue('--life-b')).toBe('30.0')
  })
})

describe('the lively profile', () => {
  it('grumbles in a long wait with a pose, and the remark is not read aloud', async () => {
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    slow(s)

    await vi.advanceTimersByTimeAsync(31_000)
    expect(chatter()).toBe('This one is slow.')
    expect(notice()).toBe('')
    expect(byId('mascot-bubble').hasAttribute('data-decorative')).toBe(true)
    expect(move()).toBe('squint')

    await vi.advanceTimersByTimeAsync(30_000)
    expect(chatter()).toBe('This is a long one.')
    expect(move()).toBe('huff')
  })

  it('is relieved when the answer comes, if the cooldown of remarks allows it', async () => {
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    slow(s)
    await vi.advanceTimersByTimeAsync(31_000)
    await vi.advanceTimersByTimeAsync(30_000)
    await vi.advanceTimersByTimeAsync(25_000)
    s.emit('request:end', { id: 1, ms: 86_000, ok: true })
    expect(chatter()).toBe('There it is.')
  })

  it('does not grumble about the panel\'s own polls', async () => {
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    s.emit('request:start', { id: 1, background: true })
    await vi.advanceTimersByTimeAsync(90_000)
    expect(chatter()).toBe('')
  })

  it('says something on waking after a long sleep', async () => {
    const raw = config()
    run(stand(raw, true), raw)
    await vi.advanceTimersByTimeAsync(20 * 60_000)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(chatter()).toBe('Oh, you are back.')
    expect(move()).toBe('stretch')
  })

  it('answers three clicks with a remark and a pose, and climbs a step with the next three', async () => {
    const raw = config()
    run(stand(raw, true), raw)
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('Hey, that tickles.')
    expect(move()).toBe('huff')
    expect(menuShut()).toBe(true)

    await vi.advanceTimersByTimeAsync(3000)
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('Okay, okay, I am awake.')
  })

  it('leaves a single click to the menu, as before', () => {
    const raw = config()
    run(stand(raw, true), raw)
    click()
    expect(menuShut()).toBe(false)
    expect(chatter()).toBe('')
  })

  it('has the last word when the person switches the quiet mode on', () => {
    const raw = config()
    run(stand(raw, true), raw)
    click()
    byId('mascot-menu-quiet').click()
    expect(chatter()).toBe('Quiet mode. Not a word.')
    expect(move()).toBe('nod')
  })

  it('has the last word when the screen has just saved the quiet mode on this page', () => {
    const raw = config()
    const h = run(stand(raw, true), raw)
    h.apply(config({ quiet: true }), true)
    expect(chatter()).toBe('Quiet mode. Not a word.')
  })

  it('says nothing about a quiet mode that a config read again brings, as after a sign-in', () => {
    const raw = config()
    const h = run(stand(raw, true), raw)
    h.apply(config({ quiet: true }))
    expect(chatter()).toBe('')
    expect(move()).toBeNull()
  })

  it('keeps that last word to itself when the administrator has silenced the mascot', () => {
    const raw = config({ quiet: true, quiet_forced: true })
    run(stand(raw, true), raw)
    click()
    expect(byId('mascot-menu-quiet').hidden).toBe(true)
    expect(chatter()).toBe('')
  })

  it('holds back what the person has switched off', async () => {
    const raw = config({ disabled_reactions: ['grumble', 'poke'] })
    const s = stand(raw, true)
    run(s, raw)
    slow(s)
    await vi.advanceTimersByTimeAsync(70_000)
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('')
    expect(menuShut()).toBe(false)
  })

  it('keeps the idle life but not the yawn and the stretch, with the life off', async () => {
    const raw = config({ disabled_reactions: ['life'] })
    run(stand(raw, true), raw)
    expect(modifiers()).not.toContain('life')
    await vi.advanceTimersByTimeAsync(298_600)
    expect(move()).toBeNull()
  })
})

describe('a language without remarks (CHR-09)', () => {
  it('turns the lively profile into the calm one: it lives, and says nothing of its own', async () => {
    const raw = config({ phrases: { en: EN } })
    const s = stand(raw, true, { locale: 'de' })
    run(s, raw)
    expect(modifiers()).toContain('life')

    slow(s)
    await vi.advanceTimersByTimeAsync(70_000)
    expect(chatter()).toBe('')
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('')
    expect(menuShut()).toBe(false)
  })

  it('brings the remarks back with the language that has them, with no reload', async () => {
    const raw = config()
    const s = stand(raw, true, { locale: 'de' })
    run(s, raw)
    s.ctx.locale = 'ru'
    slow(s)
    await vi.advanceTimersByTimeAsync(31_000)
    expect(chatter()).toBe('Медленно.')
  })
})

describe('the places where the character keeps still', () => {
  it('makes no pose while it is paused', async () => {
    const raw = config({ personality: 'calm' })
    run(stand(raw, true), raw)
    click()
    byId('mascot-menu-pause').click()
    expect(modifiers()).toContain('paused')
    expect(modifiers()).not.toContain('life')
    await vi.advanceTimersByTimeAsync(298_600)
    expect(move()).toBeNull()
  })

  it('makes no pose and no remark for a person who asks for less motion', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) => ({ matches: true, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList,
    )
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    expect(modifiers()).toContain('reduced')
    expect(modifiers()).not.toContain('life')
    await vi.advanceTimersByTimeAsync(298_600)
    expect(move()).toBeNull()
  })

  it('keeps the grumble for the person who comes back to a tab that was out of sight', async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    slow(s)
    await vi.advanceTimersByTimeAsync(40_000)
    expect(chatter()).toBe('')

    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(chatter()).toBe('This one is slow.')
  })

  it('says nothing of its own right after an error, and the error itself is still announced', async () => {
    const raw = config()
    const s = stand(raw, true)
    run(s, raw)
    s.emit('toast', { level: 'error' })
    expect(notice()).not.toBe('')
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('')
    expect(element().getAttribute('data-state')).toBe('error')
  })
})

describe('a config read again', () => {
  it('lowers the profile on the spot: the life stops and the clicks go back to the menu', () => {
    const raw = config()
    const h = run(stand(raw, true), raw)
    expect(modifiers()).toContain('life')

    h.apply(config({ personality: 'plain' }))
    expect(modifiers()).not.toContain('life')
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('')
    expect(menuShut()).toBe(false)
  })

  it('raises it as well', () => {
    const h = run(stand(config({ personality: 'plain' }), true), config({ personality: 'plain' }))
    h.apply(config({ personality: 'lively' }))
    expect(modifiers()).toContain('life')
    for (let i = 0; i < 3; i++) click()
    expect(chatter()).toBe('Hey, that tickles.')
  })
})
