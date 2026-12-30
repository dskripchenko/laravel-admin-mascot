import type { DirectorConfig } from './Director'
import { DEFAULT_CONFIG } from './Director'
import { parseMenu, sitePath, type ParsedMenu } from './menuItems'
import type { PhraseBook } from './phrases'
import { HINTS, onlyKnown, REACTIONS, type HintId } from './reactions'

export type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
export type Size = 's' | 'm' | 'l'

export interface MascotConfig {
  corner: Corner
  size: Size
  showOnLogin: boolean
  /** Whether the server holds the mascot on for this person. */
  enabled: boolean
  /** Whether phrases are off: the administrator's choice or the person's own. */
  quiet: boolean
  /** Whether the administrator has switched phrases off for everyone, so the person cannot switch them on. */
  quietForced: boolean
  paused: boolean
  /** Whether the administrator has locked the personal settings. */
  locked: boolean
  /** The path of the person's own settings in the panel's API, or null when nothing can be written. */
  api: string | null
  /** The slug of the person's own "Mascot" screen. */
  screen: string | null
  seen: HintId[]
  phrases: Record<string, PhraseBook>
  /** The project's own items for the menu, already checked. */
  menu: ParsedMenu
  director: DirectorConfig
}

const CORNERS: readonly Corner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left']
const SIZES: readonly Size[] = ['s', 'm', 'l']
const SLUG = /^[a-z0-9][a-z0-9_-]{0,63}$/

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function positive(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/** Reads what the PHP side sent as `bootstrap.extensions.mascot`, with a default for everything. */
export function parseConfig(raw: unknown, base: string = location.href): MascotConfig {
  const source = record(raw)
  const thresholds = record(source['thresholds'])

  const phrases: Record<string, PhraseBook> = {}
  for (const [locale, book] of Object.entries(record(source['phrases']))) {
    const entries = Object.entries(record(book)).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    phrases[locale] = Object.fromEntries(entries) as PhraseBook
  }

  const corner = CORNERS.find((c) => c === source['corner']) ?? 'bottom-right'
  const size = SIZES.find((s) => s === source['size']) ?? 'm'
  const screen = typeof source['screen'] === 'string' && SLUG.test(source['screen']) ? source['screen'] : null

  return {
    corner,
    size,
    showOnLogin: source['show_on_login'] === true,
    enabled: source['enabled'] === true,
    quiet: source['quiet'] === true,
    quietForced: source['quiet_forced'] === true,
    paused: source['paused'] === true,
    locked: source['locked'] === true,
    api: source['locked'] === true ? null : sitePath(source['api'], base),
    screen,
    seen: onlyKnown(HINTS, source['seen']),
    phrases,
    menu: parseMenu(source['menu'], base),
    director: {
      ...DEFAULT_CONFIG,
      thinkingMs: positive(thresholds['thinking_ms'], DEFAULT_CONFIG.thinkingMs),
      longWaitMs: positive(thresholds['long_wait_ms'], DEFAULT_CONFIG.longWaitMs),
      sleepMs: positive(thresholds['sleep_ms'], DEFAULT_CONFIG.sleepMs),
      disabled: onlyKnown(REACTIONS, source['disabled_reactions']),
    },
  }
}
