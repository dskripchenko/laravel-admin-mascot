import js from '@eslint/js'
import tseslint from 'typescript-eslint'

// The runtime is plain TypeScript for the browser, so there is no Vue tier
// and no formatter config. typescript-eslint switches no-undef off for .ts
// files, which is why no globals package is needed.
export default [
  { ignores: ['public/**', 'vendor/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['resources/ts/**/*.ts'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['resources/ts/**/*.test.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
]
