import {platforms} from './production.mjs'

const kb = bytes => (bytes / 1024).toFixed(2)
const delta = (a, b) => ((a - b) * 100 / b).toFixed(2) + '%'
const row = cells => '| ' + cells.join(' | ') + ' |'

export function render({before, after, changes}) {
  const size = (run, name) => run.find(r => r.pkg === name).jsGzip
  const comparisons = []
  const lines = platforms.map(platform => {
    const ca = platform + '-example', bp = ca + '-bp'
    const originalCA = size(before, ca), originalBP = size(before, bp)
    const custom = size(after, ca), valibot = size(after, bp)
    comparisons.push({original: originalCA / originalBP, parity: originalCA / valibot})
    return row([platform, ...[originalCA, originalBP, valibot, custom].map(kb),
      delta(originalCA, originalBP), delta(originalCA, valibot),
      kb(valibot - originalBP), kb(custom - originalCA)])
  })
  const scope = (label, match) => {
    const files = changes.filter(c => match(c.pkg))
    const prod = files.filter(f => f.kind === 'production')
    const sum = key => prod.reduce((n, f) => n + f[key], 0)
    return row([label, prod.length, sum('added'), sum('deleted'),
      prod.filter(f => /\.(tsx|vue|svelte)$/.test(f.path)).length,
      files.filter(f => f.kind === 'test').length, files.filter(f => f.kind === 'manifest').length])
  }
  const reduction = key => (comparisons.reduce((s, c) => s + (1 - c[key]), 0) * 100 / comparisons.length).toFixed(2)
  const passed = run => run.reduce((n, r) => n + r.passed, 0)
  return `# Replacing validation dependencies

[Method and limitations](../README.md#replacing-validation-dependencies) · [File changes, test counts and exact bytes](bench-validation.json)

## Validation parity

Total production JS in KiB, gzip level 9 per file. The original CA uses Valibot. Original BP uses Zod or Zod Mini. The parity comparison keeps CA unchanged and migrates BP to Valibot. Both percentage columns use the corresponding BP size as denominator. The last two columns measure the change within each app.

| Platform | CA original | BP original | BP Valibot | CA custom | Original CA vs BP | Both Valibot CA vs BP | BP change | CA change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${lines.join('\n')}

With equal weight per platform, the mean CA reduction changes from **${reduction('original')}%** to **${reduction('parity')}%**. CA has smaller JS in **${comparisons.filter(c => c.parity < 1).length} of ${comparisons.length}** pairs with Valibot on both sides. Remaining differences also reflect the choice of query, state, form and UI libraries.

## Initial JS

Gzip KiB requested on the first order-list visit. The parity comparison uses the original CA and migrated BP.

| Platform | CA original | BP original | BP Valibot | CA custom | Both Valibot CA vs BP |
| --- | ---: | ---: | ---: | ---: | ---: |
${platforms.map(platform => {
    const initial = (run, suffix = '') => run.find(r => r.pkg === platform + '-example' + suffix).initialGzip
    const ca = initial(before), bp = initial(before, '-bp'), migrated = initial(after, '-bp')
    return row([platform, kb(ca), kb(bp), kb(migrated), kb(initial(after)), delta(ca, migrated)])
  }).join('\n')}

## Migration scope

The CA experiment replaces Valibot with custom checks in domain and core once. The BP experiment moves six apps to Valibot. The targets differ, so these counts describe the two patches and cannot establish a migration effort ratio.

| Scope | Production files | Lines added | Lines deleted | UI files | Test files | Manifests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
${scope('CA shared', p => p === 'domain' || p === 'core')}
${scope('CA adapters', p => p.endsWith('-example'))}
${platforms.map(p => scope(p + ' BP', name => name === p + '-example-bp')).join('\n')}
${scope('All BP apps', p => p.endsWith('-bp'))}

## Regression checks

${passed(before)} tests passed before and ${passed(after)} after across ${before.length} package suites. Domain and core each count once. All twelve clients built and requested the orders endpoint in both runs. The Vue schema tests use the new validator API and retain the original expectations.

| Package | Before | After |
| --- | ---: | ---: |
${before.map((r, i) => row([r.pkg, r.passed, after[i].passed])).join('\n')}
`
}
