import { defineConfig } from 'vitest/config'

// One ES module, no chunks, no separate stylesheet: the shell prints a single
// <script type="module"> and the character's CSS lives inside its shadow root.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: true,
    target: 'es2022',
    lib: {
      entry: 'resources/ts/index.ts',
      formats: ['es'],
      fileName: () => 'mascot.js',
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
    cssCodeSplit: false,
    sourcemap: false,
    minify: 'esbuild',
  },
  test: {
    environment: 'happy-dom',
    include: ['resources/ts/**/*.test.ts'],
    globals: false,
  },
})
