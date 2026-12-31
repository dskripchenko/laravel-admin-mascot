import type { DirectorConfig, Profile } from './Director'
import { DEFAULT_CONFIG, PROFILES } from './Director'
import { parseHelp, type HelpConfig } from './help'
import { parseMenu, sitePath, type ParsedMenu } from './menuItems'
import { parseBooks, type PhraseBook } from './phrases'
import { HINTS, onlyKnown, REACTIONS, type HintId } from './reactions'

export type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
export type Size = 's' | 'm' | 'l'

/** The pack the panel shows: the built-in one (no `url`, the runtime carries it) or one fetched from the server. */
export interface PackRef {
  id: string
  url: string | null
  /**
   * The renderer of an adapter package that draws the pack, or null for the built-in `svg`. A `module` that is not a
   * path of this site is null here, and the runtime then shows the built-in character (SAF-03, ADR-009).
   */
  renderer: { id: string; module: string | null } | null
}

export const BUILT_IN_PACK = 'ball'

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
  /** The character the person gets, already lowered by the administrator's ceiling. The language may lower it more. */
  personality: Profile
  paused: boolean
  /** Whether the administrator has locked the personal settings. */
  locked: boolean
  /** The path of the controller of the person's own settings in the panel's API (its actions are `show` and `update`), or null when nothing can be written. */
  api: string | null
  /** The slug of the person's own "Mascot" screen. */
  screen: string | null
  seen: HintId[]
  pack: PackRef
  phrases: Record<string, PhraseBook>
  /** The project's own items for the menu, already checked. */
  menu: ParsedMenu
  /** The hints of the screens, the search and the support, already checked; nothing for a guest. */
  help: HelpConfig
  /** The notes API of the person and whether a reminder waits, or null when the person has no notes (NTE-09). Nothing of any note. */
  notes: { api: string; pending: boolean } | null
  director: DirectorConfig
}

export const CORNERS: readonly Corner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left']
const SIZES: readonly Size[] = ['s', 'm', 'l']
const SLUG = /^[a-z0-9][a-z0-9_-]{0,63}$/
const PACK_ID = /^[a-z0-9][a-z0-9-]{1,31}$/
const RENDERER_ID = /^[a-z0-9][a-z0-9-]{0,31}$/

/** The corner a value names, or null when it names none. */
export function cornerOf(value: unknown): Corner | null {
  return CORNERS.find((corner) => corner === value) ?? null
}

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

  const wanted = record(source['pack'])
  const id = typeof wanted['id'] === 'string' && PACK_ID.test(wanted['id']) ? wanted['id'] : BUILT_IN_PACK
  const url = id === BUILT_IN_PACK ? null : sitePath(wanted['url'], base)
  // A pack without a place to fetch it from cannot be shown: the built-in one stands in.
  const renderer = record(wanted['renderer'])
  const rendererId = typeof renderer['id'] === 'string' && RENDERER_ID.test(renderer['id']) && renderer['id'] !== 'svg' ? renderer['id'] : null
  const pack: PackRef =
    url === null
      ? { id: BUILT_IN_PACK, url: null, renderer: null }
      : { id, url, renderer: rendererId === null ? null : { id: rendererId, module: sitePath(renderer['module'], base) } }

  const corner = cornerOf(source['corner']) ?? 'bottom-right'
  const size = SIZES.find((s) => s === source['size']) ?? 'm'
  const personality = PROFILES.find((profile) => profile === source['personality']) ?? 'plain'
  const screen = typeof source['screen'] === 'string' && SLUG.test(source['screen']) ? source['screen'] : null
  const notes = record(source['notes'])
  const notesApi = sitePath(notes['api'], base)

  return {
    corner,
    size,
    showOnLogin: source['show_on_login'] === true,
    enabled: source['enabled'] === true,
    quiet: source['quiet'] === true,
    quietForced: source['quiet_forced'] === true,
    personality,
    paused: source['paused'] === true,
    locked: source['locked'] === true,
    api: source['locked'] === true ? null : sitePath(source['api'], base),
    screen,
    seen: onlyKnown(HINTS, source['seen']),
    pack,
    phrases: parseBooks(source['phrases']),
    menu: parseMenu(source['menu'], base),
    help: parseHelp(source['help'], base),
    notes: notesApi === null ? null : { api: notesApi, pending: notes['pending'] === true },
    director: {
      ...DEFAULT_CONFIG,
      thinkingMs: positive(thresholds['thinking_ms'], DEFAULT_CONFIG.thinkingMs),
      longWaitMs: positive(thresholds['long_wait_ms'], DEFAULT_CONFIG.longWaitMs),
      sleepMs: positive(thresholds['sleep_ms'], DEFAULT_CONFIG.sleepMs),
      disabled: onlyKnown(REACTIONS, source['disabled_reactions']),
      signalPhrases: source['signal_phrases'] === true,
      lens: source['lens'] === true,
      profile: personality,
    },
  }
}
