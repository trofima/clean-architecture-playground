import {benchmark} from './hyperfine.mjs'

const test = pkg => `(cd packages/${pkg} && npm test)`
const shared = [test('domain'), test('core')].join(' && ')
const cases = [['core+domain', shared]]
for (const framework of ['native', 'react', 'vue', 'angular', 'svelte', 'react-native']) {
  const label = framework === 'react-native' ? 'rn' : framework
  cases.push(
    [label + ' (CA)', shared + ' && ' + test(framework + '-example')],
    [label + ' (BP)', test(framework + '-example-bp')],
  )
}
benchmark('pairs', cases, {warmup: 2, runs: 10})
