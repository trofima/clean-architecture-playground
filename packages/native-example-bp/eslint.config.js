import tseslint from 'typescript-eslint'
import {commonEslintConfig} from '../../common-eslint.config.js'

export default tseslint.config(
  ...commonEslintConfig,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
    },
  },
)
