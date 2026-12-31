/**
 * What the mascot knows about the panel: the frontend API of laravel-admin,
 * version 1. It mirrors the core's `AdminEventMap` and plugin types for the
 * part the mascot uses, so the runtime does not bundle or import the panel.
 * When the core adds an event the mascot ignores it; when the core changes the
 * meaning of one, the API major changes and the panel refuses to install us.
 */
export type PageKind =
  | 'resource'
  | 'screen'
  | 'dashboard'
  | 'settings'
  | 'profile'
  | 'login'
  | 'forbidden'
  | 'notFound'
  | 'other'

export type NoticeLevel = 'info' | 'success' | 'warning' | 'error'

export type IndicatorStatus = 'ok' | 'warning' | 'error' | 'unknown'

export type RequestErrorKind = 'network' | 'unauthenticated' | 'forbidden' | 'notFound' | 'validation' | 'server'

/**
 * What the server's `Server-Timing` header said about a request (core 1.87), in milliseconds. Numbers only: never a
 * name of a metric, a description or an address (ADR-004, ADR-008). `total` is the time of the server's own work;
 * the other parts are there when the server measured them.
 */
export interface RequestTiming {
  total: number
  db?: number
  dbCount?: number
  http?: number
}

type Empty = Record<string, never>

export interface BusEvents {
  'page:enter': { kind: PageKind }
  'request:start': { id: number; background: boolean }
  'request:end': { id: number; ms: number; ok: boolean; error?: RequestErrorKind; timing?: RequestTiming }
  toast: { level: 'success' | 'error' | 'warning' | 'info' }
  'confirm:open': { destructive: boolean; origin: 'dialog' | 'action' }
  'confirm:close': { accepted: boolean }
  'reveal:open': Empty
  'reveal:close': Empty
  'search:open': Empty
  'search:close': Empty
  'search:results': { count: number; empty: boolean }
  'field:focus': { sensitive: boolean; kind: 'text' | 'password' | 'other' }
  'field:blur': Empty
  'auth:change': { authenticated: boolean; impersonating: boolean; rolePreview: boolean }
  'theme:change': { theme: 'light' | 'dark' }
  'locale:change': { locale: string }
  /** The panel read `ctx.config` again, after a sign-in without a reload. Newer cores only. */
  'config:change': Empty
  /**
   * The count of unread notifications changed (core 1.85). `added` is the growth, 0 when the count fell; `level` is the most
   * important one among the new notifications. The first read of the count is not an event. Neither the title nor the text is sent.
   */
  'notifications:change': { unread: number; added: number; level: NoticeLevel | null }
  /** An indicator of the top bar changed its status (core 1.85). Only its key and status are sent, not the label, the hint or the address. */
  'status:change': { key: string; status: IndicatorStatus }
}

export type BusEventName = keyof BusEvents

export interface PluginEvents {
  on<K extends BusEventName>(name: K, handler: (payload: BusEvents[K]) => void): () => void
  onAny(handler: (name: BusEventName, payload: unknown) => void): () => void
}

/** The shell's search (core 1.86). The mascot only asks it to open: what is typed there never reaches the mascot (ADR-004). */
export interface PluginSearch {
  open(): void
}

export interface PluginContext {
  readonly api: number
  readonly config: unknown
  readonly events: PluginEvents
  readonly user: Readonly<{ name: string; locale: string | null }> | null
  readonly session: Readonly<{ authenticated: boolean; impersonating: boolean; rolePreview: boolean }>
  readonly theme: 'light' | 'dark'
  readonly locale: string
  readonly page: PageKind | null
  readonly base: string
  readonly panel: string | null
  /** Absent in a core older than 1.86. */
  readonly search?: PluginSearch
  t(key: string, fallback?: string): string
  warn(message: string): void
}

export interface FrontendPlugin {
  name: string
  api: number
  install(ctx: PluginContext): void | (() => void)
}

export const FRONTEND_API = 1

interface PluginQueue {
  push(...plugins: FrontendPlugin[]): number
}

declare global {
  interface Window {
    __ADMIN_PLUGINS__?: FrontendPlugin[] | PluginQueue
  }
}
