import svelte from 'eslint-plugin-svelte'
import tseslint from 'typescript-eslint'
import {commonEslintConfig} from '../../common-eslint.config.js'

export default tseslint.config(
  ...commonEslintConfig,
  ...tseslint.configs.recommended,
  ...svelte.configs.recommended,
  {
    // TypeScript in components and rune modules
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.svelte'],
      },
    },
  },
  {
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
    },
  },
  {
    ignores: ['.svelte-kit/*', 'build/*', 'test-results/*', 'playwright-report/*', 'coverage/*', '.vitest/*'],
  },
)
