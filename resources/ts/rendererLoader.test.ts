import { describe, expect, it, vi } from 'vitest'
import { ballPack, type LoadedPack } from './pack'
import { loadRenderer, unsupportedField } from './rendererLoader'
import { stubRenderer } from './testkit'

const MODULE = '/vendor/stub/stub.js?v=1.0.0'

describe('loadRenderer', () => {
  it('imports the module and makes a renderer with its default function', async () => {
    const made = stubRenderer({})
    const importer = vi.fn(async () => ({ default: () => made }))
    await expect(loadRenderer(MODULE, 5000, importer)).resolves.toBe(made)
    expect(importer).toHaveBeenCalledWith(MODULE)
  })

  it.each([
    ['a module with no default', {}],
    ['a default that is not a function', { default: 5 }],
    ['a function that gives nothing', { default: () => null }],
    ['a function that gives something that is not a renderer', { default: () => ({ mount: () => undefined }) }],
    ['a function that gives a renderer without capabilities', { default: () => ({ mount() {}, play() {}, setModifiers() {}, destroy() {} }) }],
  ])('refuses %s', async (_name, module) => {
    await expect(loadRenderer(MODULE, 5000, async () => module)).rejects.toThrow(/renderer/)
  })

  it('passes on the failure of the import and of the factory', async () => {
    await expect(loadRenderer(MODULE, 5000, async () => Promise.reject(new Error('Failed to fetch module (404)')))).rejects.toThrow('404')
    await expect(loadRenderer(MODULE, 5000, async () => ({ default: () => { throw new Error('boom') } }))).rejects.toThrow('boom')
  })

  it('gives up on a module that does not arrive in time', async () => {
    vi.useFakeTimers()
    try {
      const pending = loadRenderer(MODULE, 5000, () => new Promise(() => undefined))
      const outcome = expect(pending).rejects.toThrow('in time')
      await vi.advanceTimersByTimeAsync(5001)
      await outcome
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('unsupportedField', () => {
  const pack = (manifest: Partial<LoadedPack['manifest']>): LoadedPack => ({
    ...ballPack,
    manifest: { ...ballPack.manifest, look: undefined, moves: {}, seasons: [], variables: undefined, ...manifest },
  })

  it('is null for a pack with none of the fields that need a capability', () => {
    expect(unsupportedField(pack({}), stubRenderer({}))).toBeNull()
  })

  it.each([
    ['look', { look: { group: 'eyes', radius: 3 } }],
    ['moves', { moves: { nod: { duration: 600 } } }],
    ['seasons', { seasons: ['halloween'] as const }],
    ['variables', { variables: { light: { '--mascot-body': '#fff' } } }],
  ] as const)('names %s when the renderer did not claim it', (field, manifest) => {
    expect(unsupportedField(pack(manifest), stubRenderer({}))).toBe(field)
    expect(unsupportedField(pack(manifest), stubRenderer({ [field]: true }))).toBeNull()
  })
})
