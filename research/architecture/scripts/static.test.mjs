import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {coupling, distribution, frameworkImports, frameworkPaths} from './static-metrics.mjs'
import {platforms, results} from './production.mjs'

test('medians include both middle observations and retain CC 1', () => {
  assert.deepEqual(distribution([4, 1, 3, 1]), {median: 2, mean: 2.25})
  assert.equal(distribution([5, 1, 1]).median, 1)
})

test('distinct edges, overlapping cycles, fan-in, fan-out and isolates', () => {
  const g = coupling([
    {name: 'a', internal: ['b', 'b', 'c']},
    {name: 'b', internal: ['a']},
    {name: 'c', internal: ['a']},
    {name: 'd', internal: ['a']},
    {name: 'e', internal: []},
  ])
  assert.deepEqual(g.cycles, [['a', 'b'], ['a', 'c']])
  assert.deepEqual(g.metrics[0], {name: 'a', ca: 3, ce: 2, i: 0.4})
  assert.equal(g.metrics[4].i, null)
  assert.equal(g.instability.mean, 0.6)
  assert.throws(() => coupling([{name: 'a', internal: ['missing']}]))
})

test('framework taxonomy includes routers, stores and query packages', () => {
  const ui = ['@tanstack/query-core', 'pinia', 'expo-router', 'react', 'lit', '$app']
  assert.deepEqual(frameworkImports([...ui, 'valibot', 'zod']), ui)
  assert.throws(() => frameworkImports(['unknown-package']))
})

const report = name => JSON.parse(readFileSync(join(results, 'bench-' + name + '.json'), 'utf8'))
const {modules, cases} = report('static')
const {files} = report('crr')

test('each comparison reconciles with the reuse inventory', () => {
  assert.equal(cases.length, platforms.length * 2)
  for (const platform of platforms) {
    for (const variant of ['CA', 'BP']) {
      const row = cases.find(c => c.platform === platform && c.variant === variant)
      const pkg = platform + '-example' + (variant === 'BP' ? '-bp' : '')
      const expected = files.filter(f => f.name.startsWith(pkg + '/') || (variant === 'CA' && f.layer === 'shared'))
      assert.equal(row.independent.totalLoc, expected.reduce((sum, f) => sum + f.loc, 0))
      assert.deepEqual(row.graph.metrics.map(m => m.name), expected.filter(f => !f.name.endsWith('.html')).map(f => f.name))
      assert.ok(row.complexity.count > 0)
      assert.ok(row.complexity.hardest.length)
    }
  }
})

test('domain and core keep their inward dependency direction', () => {
  for (const m of modules.filter(m => /^(domain|core)\//.test(m.name))) {
    assert.equal(m.frameworkPath, null, m.name)
    for (const target of m.internal) {
      assert.ok(target.startsWith('domain/') || (m.name.startsWith('core/') && target.startsWith('core/')), m.name)
    }
  }
})

test('framework reachability propagates through cycles only towards importers', () => {
  const node = (name, internal, implicit = []) => ({name, internal, implicit, framework: []})
  const paths = frameworkPaths([
    node('a', ['b']), node('b', ['a', 'c']), node('c', ['d'], ['JSX']),
    node('d', ['e']), node('e', ['d']),
  ])
  assert.deepEqual(paths.get('a'), ['a', 'b', 'c'])
  assert.equal(paths.has('d'), false)
  assert.equal(paths.has('e'), false)
})

test('import-free components and indirect dependencies are excluded from independence', () => {
  const byName = new Map(modules.map(m => [m.name, m]))
  for (const [source, target] of [
    ['react-native-example-bp/src/orders/data-access/orders-api.ts', 'react-native-example-bp/src/shared/backend.ts'],
    ['native-example/src/main.js', 'native-example/src/app.js'],
  ]) {
    assert.deepEqual(byName.get(source).framework, [])
    assert.deepEqual(byName.get(source).frameworkPath, [source, target])
    assert.ok(byName.get(target).framework.length)
  }
  for (const name of [
    'svelte-example/src/lib/common/PageHeader.svelte',
    'svelte-example/src/lib/dependencies/notifier.svelte.js',
    'svelte-example-bp/src/lib/orders/order-form.svelte.ts',
    'svelte-example-bp/src/routes/+layout.ts',
    'react-native-example/app/index.tsx',
  ]) {
    assert.ok(byName.get(name).implicit.length)
    assert.deepEqual(byName.get(name).frameworkPath, [name])
  }
})
