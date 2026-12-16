import {commonEslintConfig} from '../../common-eslint.config.js'

export default [
  ...commonEslintConfig, {
    ignores: ['.angular/**', 'dist/**'],
  },
]
