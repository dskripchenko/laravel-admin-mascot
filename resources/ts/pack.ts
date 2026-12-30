import ballCss from '../packs/ball/ball.css?raw'
import ballSvg from '../packs/ball/ball.svg?raw'
import ballManifest from '../packs/ball/mascot.json'
import type { MascotState, Modifiers, MoveId } from './Director'

export interface PackManifest {
  schema: number
  id: string
  name: Record<string, string>
  version: string
  author: string
  license: string
  renderer: 'svg'
  files: { image: string; styles: string }
  size: { width: number; height: number }
  anchor?: { x: number; y: number }
  look?: { group: string; radius: number }
  states: Partial<Record<MascotState, { duration?: number }>>
  /** The short poses the pack can draw, with how long each lasts in milliseconds (docs/internal/mascot-pack.md, section 4). */
  moves?: Partial<Record<MoveId, { duration: number }>>
  variables?: { light?: Record<string, string>; dark?: Record<string, string> }
}

export interface LoadedPack {
  manifest: PackManifest
  svg: string
  css: string
}

/** What replaces a state the pack does not draw (docs/internal/mascot-pack.md, section 3). */
const DEFAULT_CHAINS: Partial<Record<MascotState, MascotState[]>> = {
  'long-wait': ['thinking', 'idle'],
  shrug: ['search', 'idle'],
  blocked: ['error', 'idle'],
  offline: ['error', 'idle'],
  lost: ['shrug', 'search', 'idle'],
}

export const ballPack: LoadedPack = {
  manifest: ballManifest as unknown as PackManifest,
  svg: ballSvg,
  css: ballCss,
}

/**
 * The state the pack can draw for the one the Director chose, or null when
 * neither it nor anything in its chain is implemented: the character then
 * stays as it is.
 */
export function resolveState(state: MascotState, manifest: PackManifest): MascotState | null {
  if (manifest.states[state] !== undefined) return state
  for (const candidate of DEFAULT_CHAINS[state] ?? ['idle']) {
    if (manifest.states[candidate] !== undefined) return candidate
  }
  return null
}

export function variablesFor(manifest: PackManifest, modifiers: Modifiers): Record<string, string> {
  return (modifiers.dark ? manifest.variables?.dark : manifest.variables?.light) ?? {}
}
