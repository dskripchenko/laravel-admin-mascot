import type { LoadedPack } from './pack'
import type { Renderer, RendererCapabilities } from './Renderer'

/** A module that does not answer by then is given up on, and the built-in character is drawn. */
const MODULE_TIMEOUT_MS = 5000

type Importer = (url: string) => Promise<unknown>

const defaultImporter: Importer = (url) => import(/* @vite-ignore */ url)

/** The fields of a manifest that need a capability of the renderer, with the capability each one needs. */
const NEEDS: ReadonlyArray<readonly [keyof RendererCapabilities, (pack: LoadedPack) => boolean]> = [
  ['look', (pack) => pack.manifest.look !== undefined],
  ['moves', (pack) => Object.keys(pack.manifest.moves ?? {}).length > 0],
  ['seasons', (pack) => (pack.manifest.seasons ?? []).length > 0],
  ['variables', (pack) => Object.keys(pack.manifest.variables?.light ?? {}).length + Object.keys(pack.manifest.variables?.dark ?? {}).length > 0],
]

function isRenderer(value: unknown): value is Renderer {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate['mount'] === 'function' &&
    typeof candidate['play'] === 'function' &&
    typeof candidate['setModifiers'] === 'function' &&
    typeof candidate['destroy'] === 'function' &&
    typeof candidate['capabilities'] === 'object' &&
    candidate['capabilities'] !== null
  )
}

/**
 * Loads the module of an adapter and makes its renderer. The address is a path of the site (the config checked it).
 * Throws a reason when the module does not arrive in time, is not a module, or does not give a renderer.
 */
export async function loadRenderer(
  module: string,
  timeoutMs: number = MODULE_TIMEOUT_MS,
  importer: Importer = defaultImporter,
): Promise<Renderer> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('the module of the renderer did not arrive in time')), timeoutMs)
  })
  try {
    const loaded = await Promise.race([importer(module), late])
    const factory = (loaded as { default?: unknown } | null)?.default
    if (typeof factory !== 'function') throw new Error('the module of the renderer has no default function')
    const renderer: unknown = factory()
    if (!isRenderer(renderer)) throw new Error('the module of the renderer did not give a renderer')
    return renderer
  } finally {
    clearTimeout(timer)
  }
}

/** The first field the pack has and the renderer did not claim (the server refuses such a pack too), or null. */
export function unsupportedField(pack: LoadedPack, renderer: Renderer): keyof RendererCapabilities | null {
  for (const [field, declared] of NEEDS) {
    if (declared(pack) && renderer.capabilities[field] !== true) return field
  }
  return null
}
