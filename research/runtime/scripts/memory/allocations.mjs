import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {names, alternatives, stores, workloads} from '../stores/tasks.mjs'
import {storeCases} from './cases.mjs'
import {table} from '../statistics.mjs'

const results = new URL('../../results/', import.meta.url)
const data = JSON.parse(readFileSync(new URL('bench-allocations.json', results)))
const label = work => ({edit: 'Mixed edit', typing: '50 inputs'})[work] ?? Number(work).toLocaleString('en-US') + ' rows'
assert.equal(data.rounds.length, 10)
for (const round of data.rounds) {
  assert.deepEqual(round.map(row => row.path).sort(), storeCases.map(c => c.path).sort())
  for (const row of round) {
    const task = storeCases.find(c => c.path === row.path)
    assert.equal(row.operations, task.operations)
    assert.equal(row.warmup, task.warmup)
    assert.ok(row.allocated > 0 && row.allocated / row.operations === row.bytesEach)
  }
}

function series(path, field = 'bytesEach') {
  return data.rounds.map(round => round.find(row => row.path === path)[field])
}
function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  return (sorted[4] + sorted[5]) / 2
}
const bytes = (store, work) => median(series(store + '-' + work))
const summary = workloads.map(work => [label(work), ...stores.map(store => bytes(store, work).toFixed(1))])
const relative = workloads.map(work => [label(work), ...alternatives.map(store => {
  const delta = 100 * (bytes('minimal', work) / bytes(store, work) - 1)
  return (delta > 0 ? '+' : '') + delta.toFixed(1) + '%'
})])
const details = storeCases.map(({path, workload, operations}) => {
  const values = series(path)
  return [label(workload) + ' · ' + names[path.split('-')[0]], operations,
    Math.min(...values).toFixed(1), Math.max(...values).toFixed(1),
    median(series(path, 'minor')), median(series(path, 'major')), median(series(path, 'gcMs')).toFixed(2)]
})

const report = [
  '# Allocation pressure across state management implementations',
  'Each cell shows median cumulative V8 allocation in bytes per operation over ten independent processes. A typing operation covers 50 inputs. A list operation changes one order in the middle of the page. These figures include memory reclaimed during the loop.',
  'CA minimal is the primary comparison. CA production includes the full facade and serves as a reference.',
  table(['Operation', ...Object.values(names)], summary),
  '## CA minimal relative to each alternative',
  'Positive values mean CA minimal allocated more bytes. Each percentage compares the two medians for that workload.',
  table(['Operation', ...alternatives.map(store => names[store])], relative),
  '## Variation and garbage collection',
  'Min and max are process averages in bytes per operation. GC counts and summed GC duration are medians per measured loop. Compare these totals only within a workload because the operation counts vary.',
  table(['Workload · path', 'Operations', 'Min B/op', 'Max B/op', 'Minor GCs', 'Major GCs', 'GC ms'], details),
  '## Scope and environment',
  'The headless adapters from the [store comparison](../stores.md) deliver a synchronous snapshot per change. Store initialization, rendering and formatting are excluded. Results depend on the update algorithms, validation, reactive subscriptions and V8. They do not measure retained heap or leaks.',
  [data.cpu, data.platform.join(' '), 'Node ' + data.node, 'V8 ' + data.v8].join(' · '),
  Object.entries(data.dependencies).map(([name, version]) => name + ' ' + version).join(' · '),
  'Production source at `' + data.source + '`' + (data.packagesDirty ? ' with local changes.' : '.'),
  '[Methods](../memory.md) · [Raw measurements](bench-allocations.json) · [Retained heap and layer costs](bench-memory.md)',
]
writeFileSync(new URL('bench-allocations.md', results), report.join('\n\n') + '\n')
