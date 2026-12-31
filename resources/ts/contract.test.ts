import { describe, expect, it } from 'vitest'
import contractSource from './contract.ts?raw'

/**
 * ADR-004, SAF-01: the mascot is told what happened, never what the person
 * typed, searched, read or was told. The events are typed in contract.ts (a
 * copy of the panel's own), so a field added there has to pass this list on
 * purpose.
 */
const ALLOWED_FIELDS = new Set([
  'kind',
  'id',
  'background',
  'ms',
  'ok',
  'error',
  'level',
  'destructive',
  'origin',
  'accepted',
  'count',
  'empty',
  'sensitive',
  'authenticated',
  'impersonating',
  'rolePreview',
  'theme',
  'locale',
  'unread',
  'added',
  'key',
  'status',
  'timing',
])

/** The numbers of the server's `Server-Timing` header that a `request:end` may carry (core 1.87, EXT-15). */
const TIMING_FIELDS = ['total', 'db', 'dbCount', 'http']

function busEvents(): Map<string, string[]> {
  const body = /export interface BusEvents \{([\s\S]*?)\n\}/.exec(contractSource)?.[1] ?? ''
  const events = new Map<string, string[]>()
  for (const line of body.split('\n')) {
    const match = /^\s*'?([a-z]+(?::[a-z]+)?)'?: (.*)$/.exec(line)
    if (match === null) continue
    const [, name = '', type = ''] = match
    const inner = /^\{(.*)\}$/.exec(type.trim())?.[1] ?? ''
    const fields = [...inner.matchAll(/(\w+)\??:/g)].map((field) => field[1] ?? '')
    events.set(name, fields)
  }
  return events
}

describe('the events of the panel', () => {
  it('are read from contract.ts', () => {
    const events = busEvents()
    expect(events.size).toBeGreaterThanOrEqual(15)
    expect(events.get('field:focus')).toEqual(['sensitive', 'kind'])
  })

  it('carry a timing of four numbers and no name of a metric, description or address', () => {
    const body = /export interface RequestTiming \{([\s\S]*?)\n\}/.exec(contractSource)?.[1] ?? ''
    const fields = [...body.matchAll(/^\s*(\w+)\??: (\w+)$/gm)]
    expect(fields.map((field) => field[1])).toEqual(TIMING_FIELDS)
    expect(fields.every((field) => field[2] === 'number')).toBe(true)
    expect(busEvents().get('request:end')).toContain('timing')
  })

  it('carry no field that could hold a value, a query, a record or a message', () => {
    const unknown: string[] = []
    for (const [name, fields] of busEvents()) {
      for (const field of fields) if (!ALLOWED_FIELDS.has(field)) unknown.push(`${name}.${field}`)
    }
    expect(unknown).toEqual([])
  })
})
