import { describe, expect, it } from 'vitest'
import { HINTS, onlyKnown, REACTIONS } from './reactions'

describe('onlyKnown', () => {
  it('keeps the ids of the catalogue, once each, in the order of the catalogue', () => {
    expect(onlyKnown(REACTIONS, ['error', 'welcome', 'error', 'nope'])).toEqual(['welcome', 'error'])
  })

  it('answers nothing for what is not a list', () => {
    for (const value of [undefined, null, 'error', 4, { 0: 'error' }]) expect(onlyKnown(REACTIONS, value)).toEqual([])
  })

  it('has the ids the Director knows', () => {
    expect([...REACTIONS].sort()).toEqual(
      [
        'blocked', 'concern', 'danger', 'error', 'grumble', 'lens', 'life', 'long-wait', 'lost', 'notes', 'notifications', 'offline', 'poke',
        'privacy', 'search', 'seasons', 'shrug', 'success', 'thinking', 'welcome',
      ],
    )
    expect(HINTS).toEqual(['search'])
  })
})
