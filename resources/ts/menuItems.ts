/**
 * The project's items in the menu: what the server sends, what the runtime
 * accepts of it, and what is drawn.
 *
 * The data travels in the page's source, so nothing here is trusted: every
 * item is checked again, an address that is not http(s) or a path is refused
 * and a label is only ever set as text.
 */

/**
 * What the panel's page can listen to: a project item of the "event" kind
 * fires it on window, with the item's id in `detail.id`.
 */
export const SELECT_EVENT = 'admin-mascot:select'

export type MenuItemKind = 'link' | 'event'

export interface ParsedMenuItem {
  id: string
  /** The label in every language the server sent, by locale. */
  labels: Record<string, string>
  kind: MenuItemKind
  url: string | null
  newTab: boolean
}

export interface ParsedMenu {
  items: ParsedMenuItem[]
  /** How many items the server held back because of the limit. */
  dropped: number
}

/** An item ready to draw, in the panel's current language. */
export interface MenuItemSpec {
  id: string
  label: string
  kind: MenuItemKind
  href: string | null
  newTab: boolean
}

const ID = /^[a-z0-9][a-z0-9_.-]{0,47}$/

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

/**
 * The address as written when it is an absolute path or an http(s) address,
 * null otherwise. A script, data or protocol-relative URL never passes.
 */
export function safeUrl(raw: string, base: string): string | null {
  if (raw === '' || /\s/.test(raw) || raw.startsWith('//')) return null
  try {
    const url = new URL(raw, base)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  } catch {
    return null
  }
  return raw.startsWith('/') || /^https?:\/\//i.test(raw) ? raw : null
}

export function parseMenu(raw: unknown, base: string): ParsedMenu {
  const source = record(raw)
  const list = Array.isArray(source['items']) ? (source['items'] as unknown[]) : []
  const items: ParsedMenuItem[] = []
  const seen = new Set<string>()

  for (const entry of list) {
    const item = record(entry)
    const id = item['id']
    if (typeof id !== 'string' || !ID.test(id) || seen.has(id)) continue

    const labels: Record<string, string> = {}
    for (const [locale, text] of Object.entries(record(item['label']))) {
      if (typeof text === 'string' && text.trim() !== '') labels[locale] = text
    }
    if (Object.keys(labels).length === 0) continue

    if (item['kind'] === 'link') {
      const url = typeof item['url'] === 'string' ? safeUrl(item['url'], base) : null
      if (url === null) continue
      items.push({ id, labels, kind: 'link', url, newTab: item['new_tab'] === true })
    } else if (item['kind'] === 'event') {
      items.push({ id, labels, kind: 'event', url: null, newTab: false })
    } else {
      continue
    }
    seen.add(id)
  }

  const dropped = source['dropped']
  return { items, dropped: typeof dropped === 'number' && Number.isInteger(dropped) && dropped > 0 ? dropped : 0 }
}

/** The panel's language, then its base language, then English, then whatever there is. */
export function pickLabel(labels: Record<string, string>, locale: string, fallback: string): string {
  const language = locale.split(/[-_]/)[0] ?? locale
  return labels[locale] ?? labels[language] ?? labels['en'] ?? Object.values(labels)[0] ?? fallback
}

export function resolveItems(items: readonly ParsedMenuItem[], locale: string): MenuItemSpec[] {
  return items.map((item) => ({
    id: item.id,
    label: pickLabel(item.labels, locale, item.id),
    kind: item.kind,
    href: item.url,
    newTab: item.newTab,
  }))
}
