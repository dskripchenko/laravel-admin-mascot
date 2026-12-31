/**
 * The help of the mascot (ADR-007): the key of the screen the person is on, the card the server gives for that key,
 * the element a card points at, and the address "Contact support" leads to.
 *
 * Nothing here reads what a person typed or was shown. The key comes from the address of the page without the
 * panel's base: the ids of records and the query string never leave the browser. The server's answer is checked
 * again and only ever set as text.
 */
import { pickLabel, safeUrl, sitePath } from './menuItems'

/** The key of a screen: the same rule as `MascotHint::KEY_PATTERN` on the server. */
export const HELP_KEY = /^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/
/** The value of a `data-testid` a hint may point at: the same rule as `MascotHint::POINT_PATTERN`. Never a selector. */
export const POINT_ID = /^[a-z0-9][a-z0-9_.:-]{0,63}$/
/** An ASCII address of a mailbox: the same rule as the server's. */
const MAIL = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/
const VERSION = /^[A-Za-z0-9._+-]{1,40}$/
const MAX_KEYS = 200
const TITLE_MAX = 80
const TEXT_MAX = 280
const LABEL_MAX = 80
const PLACEHOLDER = /\{(screen|locale|version)\}/g

export interface SupportConfig {
  type: 'link' | 'mail'
  target: string
  /** The label of the menu item in every language the server sent, by locale; empty when the project gave none. */
  labels: Record<string, string>
}

/** What the browser learns about the help; the server sends nothing of it to a guest. */
export interface HelpConfig {
  /** The path of the controller of the hints in the panel's API (its action is `hint`), or null when there is none to ask. */
  api: string | null
  /** The keys of the screens this person has a hint for. */
  keys: readonly string[]
  /** Whether the menu offers the search of the panel. */
  search: boolean
  /** Whether the menu offers the question to the language model (ADR-008): the server says yes only to a person who may ask. */
  ask: boolean
  support: SupportConfig | null
  /** The version of the panel, shown in the window of the consent. */
  version: string | null
}

export const NO_HELP: HelpConfig = { api: null, keys: [], search: false, ask: false, support: null, version: null }

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function parseSupport(raw: unknown, base: string): SupportConfig | null {
  const source = record(raw)
  const target = source['target']
  if (typeof target !== 'string') return null
  if (source['type'] === 'link') {
    if (!/^https?:\/\//i.test(target) || safeUrl(target, base) === null) return null
  } else if (source['type'] !== 'mail' || !MAIL.test(target)) {
    return null
  }

  const labels: Record<string, string> = {}
  for (const [locale, text] of Object.entries(record(source['label']))) {
    if (typeof text === 'string' && text.trim() !== '') labels[locale] = text.trim().slice(0, LABEL_MAX)
  }
  return { type: source['type'], target, labels }
}

/** Reads what the PHP side sent as `help`, with a default for everything. */
export function parseHelp(raw: unknown, base: string): HelpConfig {
  const source = record(raw)
  const keys = Array.isArray(source['keys'])
    ? [...new Set((source['keys'] as unknown[]).filter((key): key is string => typeof key === 'string' && HELP_KEY.test(key)))].slice(0, MAX_KEYS)
    : []
  const version = source['version']

  return {
    api: sitePath(source['api'], base),
    keys,
    search: source['search'] === true,
    ask: source['ask'] === true,
    support: parseSupport(source['support'], base),
    version: typeof version === 'string' && VERSION.test(version) ? version : null,
  }
}

/**
 * The key of the screen an address belongs to, or null for a page without help (the sign-in, the profile, the
 * notifications). A list, a form and a record of one resource share one key.
 */
export function screenKey(pathname: string, base: string): string | null {
  const root = base.replace(/\/+$/, '')
  let path = pathname
  if (root !== '') {
    if (path !== root && !path.startsWith(`${root}/`)) return null
    path = path.slice(root.length)
  }
  path = path.replace(/\/+$/, '')
  if (path === '') return 'dashboard'

  const [, kind, slug, ...rest] = path.split('/')
  if (slug === undefined) return null
  // A resource has a list, a form to create, a record and a form to edit it: at most /r/{slug}/{id}/edit.
  const deepest = kind === 'r' ? 2 : kind === 'screens' || kind === 'settings' ? 0 : -1
  if (rest.length > deepest) return null

  const key = `${kind}/${slug}`
  return HELP_KEY.test(key) ? key : null
}

/** The card the server gives for a key. */
export interface HintCard {
  title: string
  text: string
  /** Where "More" leads: a checked address, or null. */
  url: string | null
  /** The `data-testid` of the element the card points at, or null. */
  point: string | null
}

export function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}\u2026` : text
}

/**
 * Asks for the card of a key. The server answers 404 alike for no hint and for no right, so a card that cannot be had
 * is null for every reason and the person is told only that there is none. The call is made with the session's
 * cookie, like the panel's own, and carries the key and nothing else.
 */
export async function fetchHint(api: string, key: string, locale: string): Promise<HintCard | null> {
  try {
    const response = await fetch(`${api}/hint?key=${encodeURIComponent(key)}`, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Admin-Locale': locale },
    })
    if (!response.ok) return null
    const payload = record(record(await response.json())['payload'])
    const title = typeof payload['title'] === 'string' ? payload['title'].trim() : ''
    if (title === '') return null
    const text = typeof payload['text'] === 'string' ? payload['text'].trim() : ''
    const url = typeof payload['url'] === 'string' ? safeUrl(payload['url'], location.href) : null
    const point = typeof payload['point'] === 'string' && POINT_ID.test(payload['point']) ? payload['point'] : null
    return { title: clip(title, TITLE_MAX), text: clip(text, TEXT_MAX), url, point }
  } catch {
    return null
  }
}

/** Whether an address leaves the site of the panel. */
export function isExternal(href: string): boolean {
  try {
    return new URL(href, location.href).origin !== location.origin
  } catch {
    return true
  }
}

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Where the first visible element with this `data-testid` stands, or null for none: there is no such element, it is
 * hidden (no size, `visibility: hidden`, a narrow screen took it away) or it is out of the window. The page is not
 * scrolled to it: the mascot does not move what the person is reading.
 */
export function pointBox(testId: string): Box | null {
  if (!POINT_ID.test(testId)) return null
  for (const element of Array.from(document.querySelectorAll(`[data-testid="${testId}"]`))) {
    const rect = element.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) continue
    if (getComputedStyle(element).visibility === 'hidden') continue
    if (rect.bottom <= 0 || rect.right <= 0 || rect.top >= window.innerHeight || rect.left >= window.innerWidth) continue
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
  }
  return null
}

/** What the person is asked to let go with the message. */
export interface SupportContext {
  /** The key of the screen, or null on a page without one. */
  screen: string | null
  locale: string
  version: string | null
}

export interface SupportLabels {
  screen: string
  language: string
  version: string
  subject: string
}

/** The fields that can go, with their values, in the order the window of the consent lists them. */
export function supportDetails(context: SupportContext, labels: SupportLabels): Array<{ label: string; value: string }> {
  const details: Array<{ label: string; value: string }> = []
  if (context.screen !== null) details.push({ label: labels.screen, value: context.screen })
  details.push({ label: labels.language, value: context.locale })
  if (context.version !== null) details.push({ label: labels.version, value: context.version })
  return details
}

export interface SupportLinks {
  /** The address with the context the window listed. */
  attach: string
  /** The address with none of it. */
  plain: string
  /** Whether the address leaves the panel in a new tab (a link does, a mail client does not). */
  external: boolean
}

/**
 * The two addresses the window of the consent leads to. A mail address gets a subject, and the context only in the
 * body of the "attach" one. A link gets the context where its address has the places `{screen}`, `{locale}` and
 * `{version}`, encoded; the "plain" one has them empty. Null when the address does not come out as one the
 * browser may follow.
 */
export function supportLinks(support: SupportConfig, context: SupportContext, labels: SupportLabels, base: string = location.href): SupportLinks | null {
  if (support.type === 'mail') {
    const head = `mailto:${support.target}?subject=${encodeURIComponent(labels.subject)}`
    const body = supportDetails(context, labels)
      .map((detail) => `${detail.label}: ${detail.value}`)
      .join('\r\n')
    return { attach: `${head}&body=${encodeURIComponent(body)}`, plain: head, external: false }
  }

  const fill = (values: Record<string, string>): string =>
    support.target.replace(PLACEHOLDER, (_whole, name: string) => encodeURIComponent(values[name] ?? ''))
  const attach = fill({ screen: context.screen ?? '', locale: context.locale, version: context.version ?? '' })
  const plain = fill({})
  if (safeUrl(attach, base) === null || safeUrl(plain, base) === null) return null
  return { attach, plain, external: true }
}

/** The label of the menu item for support: the project's own in the panel's language, or the mascot's. */
export function supportLabel(support: SupportConfig, locale: string, fallback: string): string {
  return pickLabel(support.labels, locale, fallback)
}
