// Size budgets of the browser files (PRF-01..03), in bytes of gzip -9.
//
// The loader is the one script the panel prints on every page, so it stays
// tiny. The runtime is fetched only for a person who is to see the mascot.
// The notes are a file of their own, fetched only for a person who opens them
// or has a reminder waiting (ADR-010). The built-in character is data inside
// the runtime and has a budget of its own.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const KB = 1024
const budgets = [
  { name: 'loader', files: ['public/mascot.js'], max: 2 * KB },
  { name: 'runtime', files: ['public/mascot-runtime.js'], max: 40 * KB },
  { name: 'notes', files: ['public/mascot-notes.js'], max: 10 * KB },
  { name: 'built-in pack', files: readdirSync('resources/packs/ball').map((file) => join('resources/packs/ball', file)), max: 30 * KB },
]

let failed = false
for (const { name, files, max } of budgets) {
  const size = files.reduce((sum, file) => sum + gzipSync(readFileSync(file), { level: 9 }).length, 0)
  const verdict = size <= max ? 'ok' : 'OVER'
  console.log(`${verdict.padEnd(4)} ${name.padEnd(14)} ${String(size).padStart(6)} of ${max} bytes gzip`)
  if (size > max) failed = true
}

// Nothing else may sit in public/: a shared chunk would mean the loader imports code.
const published = readdirSync('public').sort()
const expected = ['mascot-notes.js', 'mascot-runtime.js', 'mascot.js']
if (published.join() !== expected.join()) {
  console.log(`OVER public/ holds ${published.join(', ')}, expected ${expected.join(', ')}`)
  failed = true
}

process.exit(failed ? 1 : 0)
