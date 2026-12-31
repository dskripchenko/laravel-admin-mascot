/**
 * The question to the language model (ADR-008, HLP-04): one call, made with the session's cookie like the panel's
 * own, that carries the question and the key of the screen and nothing else.
 *
 * The text of the question is passed through and never kept: not in a variable of the module, not in the storage, not
 * in an event (SAF-11, ADR-004). The answer is only ever set as text, and its links come from the sources the server
 * names, checked again here.
 */
import { clip, isExternal } from './help'
import { safeUrl } from './menuItems'
import { csrf } from './prefsApi'

/** The same bounds as the server's (src/Help/Asker.php). */
export const QUESTION_MIN = 3
export const QUESTION_MAX = 500
const ANSWER_MAX = 2000
const TITLE_MAX = 120
const SOURCES_MAX = 6

export interface AskSource {
  title: string
  /** A checked address, or null for a source that has none. */
  href: string | null
  external: boolean
}

/**
 * What the person is told. `none`: the documentation has nothing on it (the server did not ask the model).
 * `unavailable`: any failure, for any reason, and the card never says which. `limit`: too many questions.
 */
export type AskResult =
  | { kind: 'answer'; answer: string; sources: AskSource[] }
  | { kind: 'none' }
  | { kind: 'unavailable' }
  | { kind: 'limit' }

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function readSources(raw: unknown): AskSource[] {
  if (!Array.isArray(raw)) return []
  const sources: AskSource[] = []
  for (const item of raw) {
    const source = record(item)
    const title = typeof source['title'] === 'string' ? source['title'].trim() : ''
    if (title === '') continue
    const url = typeof source['url'] === 'string' ? safeUrl(source['url'], location.href) : null
    sources.push({ title: clip(title, TITLE_MAX), href: url, external: url !== null && isExternal(url) })
    if (sources.length >= SOURCES_MAX) break
  }
  return sources
}

export async function sendQuestion(
  api: string,
  question: string,
  key: string | null,
  locale: string,
  signal: AbortSignal,
): Promise<AskResult> {
  try {
    const response = await fetch(`${api}/ask`, {
      method: 'POST',
      credentials: 'same-origin',
      signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Admin-Locale': locale,
        ...csrf(),
      },
      body: JSON.stringify(key === null ? { question } : { question, key }),
    })
    if (response.status === 429) return { kind: 'limit' }
    if (!response.ok) return { kind: 'unavailable' }

    const payload = record(record(await response.json())['payload'])
    const answer = typeof payload['answer'] === 'string' ? payload['answer'].trim() : ''
    if (answer !== '') return { kind: 'answer', answer: clip(answer, ANSWER_MAX), sources: readSources(payload['sources']) }
    return payload['reason'] === 'no_sources' ? { kind: 'none' } : { kind: 'unavailable' }
  } catch {
    return { kind: 'unavailable' }
  }
}
