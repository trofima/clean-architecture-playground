import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {paths, sizes} from './paths.mjs'

const results = new URL('../results/', import.meta.url)
const rerun = process.argv.includes('--rerun')
const output = rerun ? 'bench-layers-rerun' : 'bench-layers'
const data = JSON.parse(readFileSync(new URL(output + '.json', results)))
const {rounds, config} = data
assert.equal(rounds.length, 10, 'The t critical value assumes ten complete rounds')
assert.equal(config.rounds, rounds.length)
for (const rows of rounds) {
  assert.deepEqual(rows.map(row => row.name).sort(), paths.toSorted())
  for (const row of rows) {
    for (const value of [row.samples, row.batches, row.mean, row.batchMean, row.median, row.p95, row.p99])
      assert.ok(Number.isFinite(value) && value > 0)
    assert.ok(row.median <= row.p95 && row.p95 <= row.p99)
  }
}

const mean = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length
const sd = xs => Math.sqrt(xs.reduce((sum, x) => sum + (x - mean(xs)) ** 2, 0) / (xs.length - 1))
const series = (name, field = 'batchMean') => rounds.map(rows => rows.find(row => row.name === name)[field])
const avg = (name, field) => mean(series(name, field))
const fixed = x => x.toFixed(4)
const signed = x => (x > 0 ? '+' : '') + fixed(x)
function comparison(label, baseline, target) {
  const base = series(baseline)
  const differences = series(target).map((value, i) => value - base[i])
  const delta = mean(differences)
  const sorted = differences.toSorted((a, b) => a - b)
  const median = (sorted[4] + sorted[5]) / 2
  const margin = 2.262157 * sd(differences) / Math.sqrt(differences.length)
  const interval = '[' + signed(delta - margin) + ', ' + signed(delta + margin) + ']'
  const direction = Math.abs(delta) <= margin ? 'Unresolved' : delta > 0 ? 'Higher' : 'Lower'
  return [label, fixed(mean(base)), fixed(avg(target)), signed(delta), interval, signed(median),
    (100 * delta / mean(base)).toFixed(1) + '%', direction]
}
function table(headers, rows) {
  const line = cells => '| ' + cells.join(' | ') + ' |'
  return [line(headers), line(headers.map((_, i) => i ? '---:' : '---')), ...rows.map(line)].join('\n')
}

const main = [
  comparison('Address edit → core presentation', 'direct', 'controller'),
  comparison('Address edit → native view model', 'directUI', 'controllerUI'),
  ...sizes.map(n => comparison('Status update · ' + n + ' rows', 'direct-' + n, 'event-' + n)),
]
const steps = [
  ['Atom delivery', 'direct', 'atom'],
  ['AtomView projection', 'atom', 'view'],
  ['Change field use case', 'view', 'useCase'],
  ['Facade and disposal guard', 'useCase', 'facade'],
  ['Controller adapter', 'facade', 'controller'],
]
const headers = ['Operation', 'Direct', 'CA path', 'Mean Δ', '95% CI for mean Δ', 'Median Δ', 'Relative', 'Time change']
const formRounds = rounds.map((_, i) => {
  const pair = (from, to) => {
    const direct = series(from)[i]
    const ca = series(to)[i]
    return [fixed(direct), fixed(ca), signed(ca - direct)]
  }
  return [i + 1, ...pair('direct', 'controller'), ...pair('directUI', 'controllerUI')]
})
const stats = paths.map(name => [
  name, fixed(avg(name)), fixed(sd(series(name))),
  ...['mean', 'median', 'p95', 'p99'].map(key => fixed(avg(name, key))),
  series(name, 'samples').reduce((a, b) => a + b),
])
const diagnostics = rerun ? [
  '## System activity during the rerun',
  'The median across all workers was ' + fixed(seriesMedianBusy()) + ' busy cores. The table shows the 10,000-row event path in each round. The busy-core estimate includes all processes during the worker lifetime. Worker CPU time covers batch warm-up, measurement and statistics across all worker threads. It can exceed elapsed time. The JSON also includes one-minute system load averages.',
  table(['Round', 'Mean µs', 'System busy cores', 'Worker CPU / elapsed'], rounds.map((rows, i) => {
    const row = rows.find(row => row.name === 'event-10000')
    return [i + 1, fixed(row.batchMean), fixed(row.busyCores), fixed(row.cpuMs / row.wallMs)]
  })),
  'All measurements are retained. These counters can reveal coincident load but cannot identify its cause. The [first run](bench-layers.md) did not record load.',
] : []
function seriesMedianBusy() {
  const busy = rounds.flat().map(row => row.busyCores).sort((a, b) => a - b)
  return mean(busy.slice(busy.length / 2 - 1, busy.length / 2 + 1))
}
const report = [
  '# Runtime cost of order updates',
  'All times are microseconds per operation. The direct path calls the same production business rules and projections. The CA path routes the result through the application’s reactive state and adapters.',
  '## Matched comparisons',
  table(headers, main),
  'The first row measures form wiring through the controller. The second includes the same native presenter on both sides. List rows begin at the saved-order handler and end at core presentation. The list paths both perform the same availability checks, validation and immutable replacement.',
  'The differences use paired round means from timed batches of ' + config.batchSize + '. Median Δ shows the middle of the paired differences and is less sensitive to slow runs. An interval spanning zero is marked unresolved. It does not establish equivalence.',
  '## Address edits by round',
  table(['Round', 'Direct core', 'CA core', 'Core Δ', 'Direct UI', 'CA UI', 'UI Δ'], formRounds),
  'The controller took longer than the direct core path in ' +
    formRounds.filter(row => Number(row[3]) > 0).length + ' of 10 rounds. The slowest direct core round averaged ' +
    fixed(Math.max(...series('direct'))) + ' µs. All rounds contribute equally to the mean difference.',
  'Adding the native presenter to the controller path increased time by ' +
    fixed(avg('controllerUI') - avg('controller')) + ' µs on average. This includes formatting and construction of the entire view model.',
  '## Form breakdown',
  table(['Added step', 'Before', 'After', ...headers.slice(3)], steps.map(args => comparison(...args))),
  'These adjacent comparisons are exploratory. Each path runs in a separate process, so JIT decisions and allocation patterns can change across paths. A negative estimate does not mean that a function takes negative time.',
  '### Additional work performed',
  table(['Computation', 'Before', 'After', ...headers.slice(3)], [
    comparison('Core presentation', 'entity', 'direct'),
    comparison('Native presenter on direct path', 'direct', 'directUI'),
    comparison('Native presenter on CA path', 'controller', 'controllerUI'),
  ]),
  'These comparisons change the output. They describe the cost of computing more information and are excluded from the matched overhead estimates.',
  '## Timing distributions',
  table(['Path', 'Batch mean/op', 'Run SD', 'Single mean', 'p50', 'p95', 'p99', 'Single samples'], stats),
  'Run SD is the sample standard deviation of batch means across rounds. Single statistics are averages of per-round statistics from separately timed individual operations. Sample counts are totals. The timer can quantize short operations.',
  ...diagnostics,
  '## Environment',
  [data.cpu, data.platform.join(' '), Math.round(data.ram / 2 ** 30) + ' GiB RAM', 'Node ' + data.node,
    'V8 ' + data.v8, 'ICU ' + data.icu, 'Tinybench ' + data.tinybench].join(' · '),
  'Production source at `' + data.source + '`' + (data.packagesDirty ? ' with local package changes.' : '.'),
  '[Methods and limitations](../README.md) · [Per-process results](' + output + '.json)',
].join('\n\n')
writeFileSync(new URL(output + '.md', results), report + '\n')
