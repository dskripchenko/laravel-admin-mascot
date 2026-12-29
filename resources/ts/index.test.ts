import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BusEventName, FrontendPlugin, PluginContext } from './contract'

type Handler = (payload: unknown) => void

interface Stand {
  ctx: PluginContext & { config: unknown; session: PluginContext['session'] }
  emit(name: BusEventName, payload?: unknown): void
  signIn(config: unknown): void
  size(name: BusEventName): number
  warn: ReturnType<typeof vi.fn>
}

const docs = { id: 'docs', label: { en: 'Documentation' }, kind: 'link', url: '/docs' }
const report = { id: 'report', label: { en: 'Report' }, kind: 'event' }
const other = { id: 'other', label: { en: 'Other' }, kind: 'event' }

function stand(config: unknown, authenticated: boolean): Stand {
  const named = new Map<string, Set<Handler>>()
  const any = new Set<(name: BusEventName, payload: unknown) => void>()
  const warn = vi.fn()

  const ctx = {
    api: 1,
    config,
    events: {
      on(name: BusEventName, handler: Handler) {
        const set = named.get(name) ?? new Set<Handler>()
        set.add(handler)
        named.set(name, set)
        return () => set.delete(handler)
      },
      onAny(handler: (name: BusEventName, payload: unknown) => void) {
        any.add(handler)
        return () => any.delete(handler)
      },
    },
    user: authenticated ? { name: 'Ann Lee', locale: 'en' } : null,
    session: { authenticated, impersonating: false, rolePreview: false },
    theme: 'light',
    locale: 'en',
    page: authenticated ? 'dashboard' : 'login',
    base: '/admin',
    panel: 'admin',
    t: (key: string, fallback?: string) => fallback ?? key,
    warn,
  } as unknown as Stand['ctx']

  const emit = (name: BusEventName, payload: unknown = {}): void => {
    for (const handler of named.get(name) ?? []) handler(payload)
    for (const handler of any) handler(name, payload)
  }

  return {
    ctx,
    emit,
    // The panel signs the person in, then reads the plugins' config again.
    signIn(next) {
      ;(ctx as { session: unknown }).session = { authenticated: true, impersonating: false, rolePreview: false }
      emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
      ctx.config = next
      emit('config:change')
    },
    size: (name) => named.get(name)?.size ?? 0,
    warn,
  }
}

let plugin: FrontendPlugin
let stop: (() => void) | void

beforeAll(async () => {
  window.__ADMIN_PLUGINS__ = []
  await import('./index')
  plugin = (window.__ADMIN_PLUGINS__ as FrontendPlugin[])[0] as FrontendPlugin
})

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0)
  localStorage.clear()
})

afterEach(() => {
  if (typeof stop === 'function') stop()
  stop = undefined
  document.body.replaceChildren()
})

const root = (): ShadowRoot => (document.querySelector('admin-mascot') as HTMLElement).shadowRoot as ShadowRoot
const projectItems = (): string[] =>
  Array.from(root().querySelectorAll('[data-testid^="mascot-menu-item-"]')).map((node) =>
    (node.getAttribute('data-testid') ?? '').replace('mascot-menu-item-', ''),
  )

describe('the project items of the menu', () => {
  it('shows what the first config holds for a person who is signed in', () => {
    const s = stand({ menu: { items: [docs, report], dropped: 0 } }, true)
    stop = plugin.install(s.ctx)

    expect(projectItems()).toEqual(['docs', 'report'])
  })

  it('shows none to a guest even when the config holds some', () => {
    const s = stand({ menu: { items: [docs], dropped: 0 } }, false)
    stop = plugin.install(s.ctx)

    expect(projectItems()).toEqual([])
  })

  it('takes the items that come after a sign-in without a reload', () => {
    const s = stand({ menu: { items: [], dropped: 0 } }, false)
    stop = plugin.install(s.ctx)
    expect(projectItems()).toEqual([])

    s.signIn({ menu: { items: [docs, report], dropped: 0 } })

    expect(projectItems()).toEqual(['docs', 'report'])
  })

  it('takes the items back on a sign-out and does not show them to the next person before the new config', () => {
    const s = stand({ menu: { items: [docs], dropped: 0 } }, true)
    stop = plugin.install(s.ctx)

    s.emit('auth:change', { authenticated: false, impersonating: false, rolePreview: false })
    expect(projectItems()).toEqual([])

    s.emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
    expect(projectItems()).toEqual([])

    s.ctx.config = { menu: { items: [other], dropped: 0 } }
    s.emit('config:change')
    expect(projectItems()).toEqual(['other'])
  })

  it('replaces the items when the config is read again for the same person', () => {
    const s = stand({ menu: { items: [docs], dropped: 0 } }, true)
    stop = plugin.install(s.ctx)

    s.ctx.config = { menu: { items: [report, other], dropped: 0 } }
    s.emit('config:change')

    expect(projectItems()).toEqual(['report', 'other'])
  })

  it('shows nothing from a config that arrives while nobody is signed in', () => {
    const s = stand({ menu: { items: [], dropped: 0 } }, false)
    stop = plugin.install(s.ctx)

    s.ctx.config = { menu: { items: [docs], dropped: 0 } }
    s.emit('config:change')

    expect(projectItems()).toEqual([])
  })

  it('warns once per config that held items back', () => {
    const s = stand({ menu: { items: [docs], dropped: 2 } }, true)
    stop = plugin.install(s.ctx)
    expect(s.warn).toHaveBeenCalledTimes(1)
    expect(s.warn).toHaveBeenCalledWith(expect.stringContaining('2 project menu item(s)'))

    s.ctx.config = { menu: { items: [docs], dropped: 0 } }
    s.emit('config:change')
    expect(s.warn).toHaveBeenCalledTimes(1)

    s.ctx.config = { menu: { items: [docs], dropped: 3 } }
    s.emit('config:change')
    expect(s.warn).toHaveBeenCalledTimes(2)
    expect(s.warn).toHaveBeenLastCalledWith(expect.stringContaining('3 project menu item(s)'))
  })

  it('stops listening for the config on teardown', () => {
    const s = stand({ menu: { items: [docs], dropped: 0 } }, true)
    stop = plugin.install(s.ctx)
    expect(s.size('config:change')).toBe(1)

    if (typeof stop === 'function') stop()
    stop = undefined

    expect(s.size('config:change')).toBe(0)
  })

  it('sends only the id when an event item is chosen', () => {
    const s = stand({ menu: { items: [report], dropped: 0 } }, true)
    stop = plugin.install(s.ctx)
    const heard = vi.fn()
    window.addEventListener('admin-mascot:select', heard)

    ;(root().querySelector('[data-testid="mascot-menu-button"]') as HTMLElement).click()
    ;(root().querySelector('[data-testid="mascot-menu-item-report"]') as HTMLElement).click()
    window.removeEventListener('admin-mascot:select', heard)

    expect(heard).toHaveBeenCalledTimes(1)
    expect((heard.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({ id: 'report' })
  })
})
