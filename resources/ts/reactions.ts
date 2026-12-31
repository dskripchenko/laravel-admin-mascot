/**
 * The reactions a person or an administrator can switch off, and the hints a
 * person can have seen. The same ids live in src/Reactions.php; a test keeps
 * the two lists equal.
 */
export const REACTIONS = [
  'welcome',
  'thinking',
  'long-wait',
  'search',
  'shrug',
  'success',
  'error',
  'danger',
  'privacy',
  'blocked',
  'lost',
  'offline',
  'notifications',
  'concern',
  'lens',
  'life',
  'grumble',
  'poke',
  'seasons',
  'notes',
] as const

export type ReactionId = (typeof REACTIONS)[number]

export const HINTS = ['search'] as const

export type HintId = (typeof HINTS)[number]

/** The known ids of a list the server sent, once each, in the order of the catalogue. */
export function onlyKnown<T extends string>(known: readonly T[], value: unknown): T[] {
  if (!Array.isArray(value)) return []
  return known.filter((id) => value.includes(id))
}
