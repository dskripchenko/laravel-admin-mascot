import { defineConfig } from 'vite'

// The third file: the notes (ADR-010). A pass of its own, so that it shares no chunk with the runtime, and it does not
// empty `public`: the first pass (vite.config.ts) does that and builds the loader and the runtime.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: false,
    target: 'es2022',
    lib: {
      entry: { 'mascot-notes': 'resources/ts/notes/index.ts' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    cssCodeSplit: false,
    sourcemap: false,
    minify: 'esbuild',
  },
})
