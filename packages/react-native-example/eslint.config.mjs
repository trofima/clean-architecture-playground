import {commonEslintConfig} from '../../common-eslint.config.js'

export default [
  ...commonEslintConfig,
  {
    ignores: [
      'android/**',
      'ios/**',
      'babel.config.js',
      'metro.config.js',
      '.prettierrc.js',
      'index.js',
    ],
  },
]
