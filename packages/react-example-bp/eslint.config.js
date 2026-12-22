import {defineConfig, globalIgnores} from 'eslint/config'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import {commonEslintConfig} from '../../common-eslint.config.js'

export default defineConfig(
  globalIgnores(['src/routeTree.gen.ts', 'coverage', 'dist']),
  ...commonEslintConfig,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.recommended,
      // Includes the React Compiler's rules
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
    },
  },
  {
    // A route file exports its route, not a component
    files: ['src/routes/**/*.tsx'],
    rules: {'react-refresh/only-export-components': 'off'},
  },
)
