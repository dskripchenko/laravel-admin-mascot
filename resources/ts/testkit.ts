/**
 * A stand-in for the panel's plugin context, for the tests of the loader and
 * the runtime. The real context's `config`, `session` and `locale` are live
 * getters; here they are plain fields a test may change.
 */
import { vi } from 'vitest'
import type { BusEventName, PageKind, PluginContext } from './contract'

type Handler = (payload: unknown) => void

export interface Stand {
  ctx: PluginContext & { config: unknown; session: PluginContext['session']; page: PageKind | null; locale: string }
  emit(name: BusEventName, payload?: unknown): void
  /** The panel signs the person in, then reads the plugins' config again. */
  signIn(config: unknown): void
  signOut(): void
  /** How many handlers listen for one named event. */
  size(name: BusEventName): number
  /** How many handlers listen to everything. */
  anySize(): number
  warn: ReturnType<typeof vi.fn>
}

export function stand(config: unknown, authenticated: boolean, extra: Partial<PluginContext> = {}): Stand {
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
    ...extra,
  } as unknown as Stand['ctx']

  const emit = (name: BusEventName, payload: unknown = {}): void => {
    for (const handler of [...(named.get(name) ?? [])]) handler(payload)
    for (const handler of [...any]) handler(name, payload)
  }

  return {
    ctx,
    emit,
    signIn(next) {
      ctx.session = { authenticated: true, impersonating: false, rolePreview: false }
      emit('auth:change', { authenticated: true, impersonating: false, rolePreview: false })
      ctx.config = next
      emit('config:change')
    },
    signOut() {
      ctx.session = { authenticated: false, impersonating: false, rolePreview: false }
      emit('auth:change', { authenticated: false, impersonating: false, rolePreview: false })
    },
    size: (name) => named.get(name)?.size ?? 0,
    anySize: () => any.size,
    warn,
  }
}
