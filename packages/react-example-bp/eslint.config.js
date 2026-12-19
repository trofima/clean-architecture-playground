import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import {commonEslintConfig} from '../../common-eslint.config.js'

export default tseslint.config(
  ...commonEslintConfig,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
    },
  },
)
