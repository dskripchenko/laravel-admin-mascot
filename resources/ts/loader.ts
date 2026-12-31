/**
 * The loader: the one script the panel's shell prints for the mascot. It is
 * small on purpose (PRF-01). It reads the config the panel already holds and
 * fetches the runtime (mascot-runtime.js) only when a person is to see the
 * mascot: the mascot is on, the screen is wide enough, the person is signed in
 * (or the panel shows it on the login page), and the server holds no do-not-disturb.
 *
 * It imports types only. A value import would make the bundler share a chunk
 * with the runtime, and the loader would no longer be small.
 *
 * The runtime is a dynamic import(), which a Content-Security-Policy must
 * allow: script-src 'self' (the panel's own origin) is enough.
 */
import type { BusEvents, FrontendPlugin, PluginContext } from './contract'
import type { RuntimeHandle, RuntimeHost } from './runtime'

interface Runtime {
  start(ctx: PluginContext, raw: unknown, host: RuntimeHost): RuntimeHandle
}

export type LoadRuntime = () => Promise<Runtime>

const FRONTEND_API = 1
const WIDE = '(min-width: 768px)'
/** The longest a timer may wait: a larger delay fires at once. */
const MAX_TIMER_MS = 2 ** 31 - 1
const NAME = /^mascot(-[a-z0-9_-]{1,62})?$/
/** A path of this site, as the PHP side sends it; whitespace, backslashes and control characters never. */
// eslint-disable-next-line no-control-regex -- refusing control characters is the point
const SITE_PATH = /^\/(?!\/)[^\s\\\x00-\x1f\x7f]*$/

type Raw = Record<string, unknown>

function rec(value: unknown): Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {}
}

function idle(run: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(run, { timeout: 2000 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(run, 200)
  return () => clearTimeout(id)
}

function supervise(ctx: PluginContext, load: LoadRuntime): () => void {
  let raw = rec(ctx.config)
  let runtime: Runtime | null = null
  let handle: RuntimeHandle | null = null
  let loading: (() => void) | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let refreshTimer: ReturnType<typeof setTimeout> | null = null
  /** The next evaluation follows a config just read from the server. */
  let fresh = false
  let crashed = false
  let disposed = false
  const wide = matchMedia(WIDE)

  /** The config as this moment's person may see it: after a sign-out nothing of the last person is left in it. */
  const view = (): Raw =>
    ctx.session.authenticated
      ? raw
      : { ...raw, api: null, screen: null, menu: null, help: null, notes: null, hidden_until: null, paused: false, seen: [] }

  const stopRuntime = (): void => {
    handle?.stop()
    handle = null
  }

  const host: RuntimeHost = {
    crashed() {
      crashed = true
      stopRuntime()
    },
  }

  const fetchRuntime = (): void => {
    if (runtime !== null || loading !== null) return
    loading = idle(() => {
      load().then(
        (loaded) => {
          loading = null
          runtime = loaded
          evaluate()
        },
        (error: unknown) => {
          loading = null
          crashed = true
          ctx.warn(`The mascot could not be loaded: ${error instanceof Error ? error.message : String(error)}`)
        },
      )
    })
  }

  function evaluate(): void {
    if (disposed || crashed) return
    if (timer !== null) clearTimeout(timer)
    timer = null

    const config = view()
    const resumeAt = typeof config['hidden_until'] === 'number' ? config['hidden_until'] : 0
    const justRead = fresh
    fresh = false
    const wanted =
      config['enabled'] === true && wide.matches && (ctx.session.authenticated || config['show_on_login'] === true)
    if (!wanted) return stopRuntime()

    const wait = resumeAt - Date.now()
    if (wait > 0) {
      stopRuntime()
      timer = setTimeout(evaluate, Math.min(wait, MAX_TIMER_MS))
      return
    }

    if (handle !== null) return handle.apply(config, justRead)
    if (runtime === null) return fetchRuntime()
    try {
      handle = runtime.start(ctx, config, host)
    } catch (error) {
      crashed = true
      ctx.warn(`The mascot stopped after an error: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /** The person's own screen is open: what was saved there changes the mascot now, without a reload. */
  const refresh = async (): Promise<void> => {
    const api = raw['api']
    if (typeof api !== 'string' || !SITE_PATH.test(api) || !ctx.session.authenticated) return
    try {
      const response = await fetch(`${api}/show`, {
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Admin-Locale': ctx.locale },
      })
      if (!response.ok || disposed) return
      const prefs = rec(rec(rec(await response.json())['payload'])['prefs'])
      raw = { ...raw, ...prefs }
      fresh = true
      evaluate()
    } catch {
      // The config in hand stays.
    }
  }

  const onScreen = (): boolean => {
    const slug = raw['screen']
    return typeof slug === 'string' && location.pathname.replace(/\/+$/, '') === `${ctx.base}/screens/${slug}`
  }

  const onRequestEnd = (event: BusEvents['request:end']): void => {
    if (!event.ok || !onScreen()) return
    if (refreshTimer !== null) clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => void refresh(), 400)
  }

  const onConfig = (): void => {
    raw = rec(ctx.config)
    evaluate()
  }

  const undo = [
    ctx.events.on('auth:change', evaluate),
    ctx.events.on('config:change', onConfig),
    ctx.events.on('request:end', onRequestEnd),
  ]
  wide.addEventListener('change', evaluate)

  evaluate()

  return () => {
    disposed = true
    for (const off of undo) off()
    wide.removeEventListener('change', evaluate)
    if (timer !== null) clearTimeout(timer)
    if (refreshTimer !== null) clearTimeout(refreshTimer)
    loading?.()
    stopRuntime()
  }
}

export function makePlugin(load: LoadRuntime, name: string): FrontendPlugin {
  return { name, api: FRONTEND_API, install: (ctx) => supervise(ctx, load) }
}

/** A panel with its own mascot plugin has its URL say so: `mascot.js?plugin=mascot-client`. */
export function pluginName(url: string): string {
  try {
    const wanted = new URL(url).searchParams.get('plugin')
    return wanted !== null && NAME.test(wanted) ? wanted : 'mascot'
  } catch {
    return 'mascot'
  }
}

/** The runtime sits next to the loader and takes its query along (the version, the plugin name). */
export function runtimeUrl(url: string): string {
  const self = new URL(url)
  return new URL(`mascot-runtime.js${self.search}`, self).href
}

const here = import.meta.url
;(window.__ADMIN_PLUGINS__ ??= []).push(
  makePlugin(() => import(/* @vite-ignore */ runtimeUrl(here)) as Promise<Runtime>, pluginName(here)),
)
