import {readFileSync, writeFileSync} from 'node:fs'
import {summarize, table} from '../statistics.mjs'
import {stores, workloads as allWorkloads} from './tasks.mjs'

const results = new URL('../../results/', import.meta.url)
const data = JSON.parse(readFileSync(new URL('bench-stores.json', results)))
const workloads = data.collectionsOnly ? allWorkloads.filter(Number) : allWorkloads
const paths = workloads.flatMap(work => stores.map(store => store + '-' + work))
const {avg, comparison, fixed, series, sd} = summarize(data, paths)
const names = {plain: 'Plain JS', ca: 'CA', zustand: 'Zustand', pinia: 'Pinia', ngrx: 'NgRx Signals'}
const label = work => ({edit: 'Mixed edit', typing: '50 inputs'})[work] ?? Number(work).toLocaleString('en-US') + ' rows'
const summary = workloads.map(work => [label(work), ...stores.map(store => fixed(avg(store + '-' + work)))])
const pairs = workloads.flatMap(work => stores.filter(store => store !== 'ca').map(store =>
  comparison(label(work) + ' · ' + names[store], store + '-' + work, 'ca-' + work)))
const distributions = paths.map(path => {
  const [store, work] = path.split('-')
  return [label(work) + ' · ' + names[store], fixed(sd(series(path))),
    ...['mean', 'median', 'p95', 'p99'].map(key => fixed(avg(path, key))),
    series(path, 'samples').reduce((a, b) => a + b)]
})
const cpu = data.rounds.flat().map(row => row.busyCores).sort((a, b) => a - b)
const report = [
  '# Order updates across state management implementations',
  'The same inputs produced matching synchronous outputs across all five implementations. These are warm Node.js measurements through one consumer. They exclude UI formatting, framework rendering and network requests.',
  '## Mean time in microseconds',
  table(['Operation', ...Object.values(names)], summary),
  ...(data.collectionsOnly ? [] : ['A mixed edit is one field change. The 50-input row times an entire typing sequence.']),
  'Each list operation changes the payment status of the middle order.',
  '## Interpreting the list results',
  'All five implementations use `map` to update every matching row. The timed fixtures have unique IDs. A separate correctness check covers duplicate IDs. The alternatives check availability once. CA checks availability in the use case and again in the entity. None of the handlers revalidates saved statuses. These timings do not isolate the cost of individual checks.',
  '## Paired differences',
  'Positive values mean CA took longer. Relative change uses the alternative as the denominator. The intervals cover mean differences across ten paired rounds and are pointwise. Small differences can be sensitive to process scheduling.',
  table(['Workload · alternative', 'Alternative', 'CA', 'Mean Δ', '95% CI for mean Δ', 'Median Δ', 'Relative', 'CA time'], pairs),
  '## Individual timings in microseconds',
  table(['Workload · implementation', 'Run SD', 'Mean', 'p50', 'p95', 'p99', 'Samples'], distributions),
  'Run SD describes the spread of batch means across rounds. Other timings average statistics from individual calls within each round. Timer granularity affects short calls.',
  '## Environment',
  [data.cpu, data.platform.join(' '), 'Node ' + data.node, 'V8 ' + data.v8, 'Tinybench ' + data.tinybench].join(' · '),
  Object.entries(data.dependencies).map(([name, version]) => name + ' ' + version).join(' · '),
  'System activity averaged between ' + cpu[0].toFixed(2) + ' and ' + cpu.at(-1).toFixed(2) +
    ' busy cores per worker, including the benchmark. All ' + cpu.length + ' measurements are included.',
  'Production source at `' + data.source + '`' + (data.packagesDirty ? ' with local changes.' : '.'),
  '[Methods and limitations](../stores.md) · [Per-process measurements](bench-stores.json)',
].join('\n\n')
writeFileSync(new URL('bench-stores.md', results), report + '\n')
