import ballCss from '../packs/ball/ball.css?raw'
import ballSvg from '../packs/ball/ball.svg?raw'
import ballManifest from '../packs/ball/mascot.json'
import type { MascotState, Modifiers, MoveId, PlayState } from './Director'
import { parseBooks, type PhraseBook } from './phrases'
import { SEASONS, type SeasonId } from './seasons'

/** The renderer the host has in itself; any other id names an adapter package (ADR-009). */
export const BUILT_IN_RENDERER = 'svg'

export interface PackManifest {
  schema: number
  id: string
  name: Record<string, string>
  version: string
  author: string
  license: string
  /** `svg` or the id of an adapter's renderer. */
  renderer: string
  files: Record<string, string>
  size: { width: number; height: number }
  anchor?: { x: number; y: number }
  look?: { group: string; radius: number }
  states: Partial<Record<MascotState, { duration?: number }>>
  /** The seasonal looks the pack draws (R-19); the runtime asks for one only when the renderer can draw it too. */
  seasons?: readonly SeasonId[]
  /** The short poses the pack can draw, with how long each lasts in milliseconds (docs/internal/mascot-pack.md, section 4). */
  moves?: Partial<Record<MoveId, { duration: number }>>
  variables?: { light?: Record<string, string>; dark?: Record<string, string> }
  /** What stands in for a state the pack does not draw: the first state of the list that it does. Overrides the default chain. */
  fallbacks?: Partial<Record<string, readonly string[]>>
  /** What the character says in its own voice, by language (I18-04). */
  phrases?: Record<string, PhraseBook>
}

export interface LoadedPack {
  manifest: PackManifest
  /** Empty for a pack of an adapter's renderer: its drawing is in `data`. */
  svg: string
  css: string
  /** What the adapter's server side checked and made for its module; the host does not look inside. Absent for `svg`. */
  data?: unknown
}

/** What replaces a state the pack does not draw (docs/internal/mascot-pack.md, section 3; src/Pack/ManifestValidator.php keeps the same list). */
const DEFAULT_CHAINS: Partial<Record<string, readonly string[]>> = {
  'long-wait': ['thinking', 'idle'],
  shrug: ['search', 'idle'],
  celebrate: ['success', 'idle'],
  blocked: ['error', 'idle'],
  offline: ['error', 'idle'],
  lost: ['shrug', 'search', 'idle'],
}

/** The vocabulary of states and poses of schema 1: a pack naming anything else is not read. */
const STATE_NAMES: readonly string[] = [
  'idle', 'sleep', 'welcome', 'thinking', 'long-wait', 'search', 'shrug', 'success',
  'celebrate', 'error', 'danger', 'privacy', 'blocked', 'lost', 'offline', 'point-at',
]
const MOVE_NAMES: readonly string[] = ['yawn', 'stretch', 'squint', 'huff', 'nod']

const PACK_ID = /^[a-z0-9][a-z0-9-]{1,31}$/
const RENDERER_ID = /^[a-z0-9][a-z0-9-]{0,31}$/
const VARIABLE = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/
/** The server holds a drawing to 100 KB and a stylesheet to 50 KB; a bigger text is not from it. */
const MAX_TEXT = 150_000
/** The data an adapter's server side made: bigger than this is not from it (src/Pack/PackValidator.php holds the files to 200 KB). */
const MAX_DATA = 1_000_000
const MAX_VARIABLE_VALUE = 100
const FETCH_TIMEOUT_MS = 5000

export const ballPack: LoadedPack = {
  manifest: ballManifest as unknown as PackManifest,
  svg: ballSvg,
  css: ballCss,
}

/**
 * The state the pack can draw for the one the Director chose, or null when
 * neither it nor anything in its chain is implemented: the character then
 * stays as it is. The pack's own chain for a state comes before the default.
 */
export function resolveState(state: PlayState, manifest: PackManifest): PlayState | null {
  const draws = (name: string): boolean => manifest.states[name as MascotState] !== undefined
  if (draws(state)) return state
  for (const candidate of manifest.fallbacks?.[state as MascotState] ?? DEFAULT_CHAINS[state] ?? ['idle']) {
    if (draws(candidate)) return candidate as MascotState
  }
  return null
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function theme(value: unknown): Record<string, string> | undefined {
  const entries = Object.entries(record(value)).filter(
    (entry): entry is [string, string] =>
      VARIABLE.test(entry[0]) && typeof entry[1] === 'string' && entry[1].length <= MAX_VARIABLE_VALUE && !/url\(/i.test(entry[1]),
  )
  return entries.length === 0 ? undefined : Object.fromEntries(entries)
}

/** What a pack may say in its own voice: the remarks of the character, not the labels of the menu and the cards of the help (the server refuses those too). */
function ownPhrases(raw: unknown): Record<string, PhraseBook> {
  return Object.fromEntries(
    Object.entries(parseBooks(raw)).map(([locale, book]) => [
      locale,
      Object.fromEntries(Object.entries(book).filter(([id]) => !id.startsWith('menu.') && !id.startsWith('help.'))) as PhraseBook,
    ]),
  )
}

/** The drawing is the server's, cleaned; this is a second look at what is about to be moved into the page. */
function checkDrawing(svg: string): void {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  if (doc.documentElement.localName !== 'svg' || doc.querySelector('parsererror') !== null) {
    throw new Error('the drawing is not a readable SVG')
  }
  for (const node of Array.from(doc.querySelectorAll('*'))) {
    if (node.localName === 'script' || node.localName === 'foreignObject') throw new Error(`the drawing holds <${node.localName}>`)
    if (Array.from(node.attributes).some((attribute) => /^on/i.test(attribute.name))) throw new Error('the drawing holds an event handler')
  }
}

/**
 * Reads what the server sends for a pack (`payload` of the pack route). It keeps only what the renderer uses, in
 * the shape it uses it, and throws a reason when the pack cannot be shown.
 */
export function parsePack(raw: unknown): LoadedPack {
  const source = record(raw)
  const manifest = record(source['manifest'])

  if (manifest['schema'] !== 1) throw new Error('the pack is of a schema this version does not read')
  const id = manifest['id']
  if (typeof id !== 'string' || !PACK_ID.test(id)) throw new Error('the pack has no valid id')
  const renderer = manifest['renderer']
  if (typeof renderer !== 'string' || !RENDERER_ID.test(renderer)) throw new Error('the pack names no valid renderer')

  let svg = ''
  let css = ''
  let data: unknown
  if (renderer === BUILT_IN_RENDERER) {
    const drawing = source['svg']
    const styles = source['css']
    if (typeof drawing !== 'string' || typeof styles !== 'string' || drawing === '' || drawing.length > MAX_TEXT || styles.length > MAX_TEXT) {
      throw new Error('the drawing or the stylesheet is missing or too big')
    }
    svg = drawing
    css = styles
    checkDrawing(svg)
  } else {
    data = source['data']
    if (typeof data !== 'object' || data === null || JSON.stringify(data).length > MAX_DATA) {
      throw new Error(`the pack of the renderer ${renderer} has no data, or too much`)
    }
  }

  const states: Partial<Record<MascotState, { duration?: number }>> = {}
  for (const [name, state] of Object.entries(record(manifest['states']))) {
    if (!STATE_NAMES.includes(name)) continue
    const duration = record(state)['duration']
    states[name as MascotState] = typeof duration === 'number' && duration > 0 ? { duration } : {}
  }
  if (states.idle === undefined) throw new Error('the pack does not draw the idle state')

  const moves: Partial<Record<MoveId, { duration: number }>> = {}
  for (const [name, move] of Object.entries(record(manifest['moves']))) {
    const duration = record(move)['duration']
    if (MOVE_NAMES.includes(name) && typeof duration === 'number' && duration > 0) moves[name as MoveId] = { duration }
  }

  const fallbacks: Partial<Record<string, readonly string[]>> = {}
  for (const [name, chain] of Object.entries(record(manifest['fallbacks']))) {
    if (!STATE_NAMES.includes(name) || !Array.isArray(chain)) continue
    fallbacks[name] = chain.filter((item): item is string => typeof item === 'string' && STATE_NAMES.includes(item))
  }

  const look = record(manifest['look'])
  const files = record(manifest['files'])
  const size = record(manifest['size'])
  const variables = record(manifest['variables'])
  const names = Object.entries(record(manifest['name'])).filter((entry): entry is [string, string] => typeof entry[1] === 'string')

  const seasons = Array.isArray(manifest['seasons']) ? SEASONS.filter((season) => (manifest['seasons'] as unknown[]).includes(season)) : []

  return {
    manifest: {
      schema: 1,
      id,
      name: Object.fromEntries(names),
      version: text(manifest['version']),
      author: text(manifest['author']),
      license: text(manifest['license']),
      renderer,
      files: Object.fromEntries(Object.entries(files).filter((entry): entry is [string, string] => typeof entry[1] === 'string')),
      size: { width: count(size['width']), height: count(size['height']) },
      ...(typeof look['group'] === 'string' && typeof look['radius'] === 'number' ? { look: { group: look['group'], radius: look['radius'] } } : {}),
      states,
      ...(seasons.length > 0 ? { seasons } : {}),
      moves,
      fallbacks,
      variables: { light: theme(variables['light']), dark: theme(variables['dark']) },
      phrases: ownPhrases(manifest['phrases']),
    },
    svg,
    css,
    ...(renderer === BUILT_IN_RENDERER ? {} : { data }),
  }
}

/**
 * Fetches a pack from the address the config names. The address carries a stamp of the content, so the browser
 * keeps the answer for good. Throws a reason on any failure; the runtime then keeps the built-in character.
 */
export async function fetchPack(url: string, fetcher: typeof fetch = fetch, timeoutMs: number = FETCH_TIMEOUT_MS): Promise<LoadedPack> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetcher(url, { credentials: 'omit', headers: { Accept: 'application/json' }, signal: controller.signal })
    if (!response.ok) throw new Error(`the server answered ${response.status}`)
    return parsePack(record(record(await response.json())['payload']))
  } finally {
    clearTimeout(timer)
  }
}

export function variablesFor(manifest: PackManifest, modifiers: Modifiers): Record<string, string> {
  return (modifiers.dark ? manifest.variables?.dark : manifest.variables?.light) ?? {}
}
