import { defineConfig } from 'vitest/config'

// Two ES modules and nothing else: the loader (mascot.js) is what the shell
// prints; the runtime (mascot-runtime.js) is fetched by the loader when a
// person is to see the mascot. No shared chunk, no stylesheet: the character's
// CSS lives inside its shadow root. The loader imports types only, so each
// entry stands alone.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: true,
    target: 'es2022',
    lib: {
      entry: {
        mascot: 'resources/ts/loader.ts',
        'mascot-runtime': 'resources/ts/runtime.ts',
      },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    cssCodeSplit: false,
    sourcemap: false,
    minify: 'esbuild',
  },
  test: {
    environment: 'happy-dom',
    include: ['resources/ts/**/*.test.ts'],
    globals: false,
    coverage: {
      provider: 'v8',
      include: ['resources/ts/**/*.ts'],
      // contract.ts and notesKit.ts are types only; the testkits are the tests' own stand-ins for the panel and for the notes API.
      exclude: ['resources/ts/**/*.test.ts', 'resources/ts/testkit.ts', 'resources/ts/notes/testkit.ts', 'resources/ts/contract.ts', 'resources/ts/notesKit.ts'],
      reporter: ['text'],
      // TEST-01: 70% of the frontend logic.
      thresholds: { lines: 70 },
    },
  },
})
