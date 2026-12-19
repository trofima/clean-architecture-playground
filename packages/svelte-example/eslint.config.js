import {commonEslintConfig} from '../../common-eslint.config.js'

const runes = ['$state', '$derived', '$effect', '$props', '$bindable', '$inspect', '$host']

export default [
  ...commonEslintConfig, {
    files: ['**/*.svelte.js', '**/*.svelte.test.js'],
    languageOptions: {
      globals: Object.fromEntries(runes.map((rune) => [rune, 'readonly'])),
    },
  }, {
    ignores: ['**/.svelte-kit/*', 'build/*', 'test-results/*', 'playwright-report/*'],
  },
]
