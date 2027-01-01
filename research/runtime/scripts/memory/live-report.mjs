import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {table} from '../statistics.mjs'
import {names, stores} from '../stores/tasks.mjs'
import {sizes} from '../paths.mjs'
import {liveCases} from './cases.mjs'

const results = new URL('../../results/', import.meta.url)
const data = JSON.parse(readFileSync(new URL('bench-retained.json', results)))
const label = size => size ? size.toLocaleString('en-US') + ' rows' : 'Edited form'
const key = ({store, size}) => store + '-' + size
const kib = bytes => (bytes / 1024).toFixed(2)
const median = values => {
  const sorted = values.toSorted((a, b) => a - b)
  return (sorted[4] + sorted[5]) / 2
}

assert.equal(data.rounds.length, 10)
for (const round of data.rounds) {
  assert.deepEqual(round.map(key).sort(), liveCases.map(key).sort())
  for (const row of round) {
    const task = liveCases.find(t => key(t) === key(row))
    assert.deepEqual(row.samples.map(point => point.count), task.counts)
    assert.equal(row.verified, task.counts.at(-1))
    for (const sample of row.samples)
      assert.equal(sample.bytesEach, (sample.heap - row.baseline) / sample.count)
  }
}
function series(store, size) {
  return data.rounds.map(round => round.find(row => row.store === store && row.size === size).samples.at(-1).bytesEach)
}

const summary = [0, ...sizes].map(size =>
  [label(size), ...stores.map(store => kib(median(series(store, size))))])
const details = liveCases.map(({store, size, counts}) => {
  const values = series(store, size)
  return [label(size) + ' · ' + names[store], counts.at(-1),
    Math.round(median(values)), Math.round(Math.min(...values)), Math.round(Math.max(...values))]
})
const report = [
  '# Retained heap per active instance',
  'Each cell estimates the additional JavaScript heap in KiB for one independently editable form or one whole list after a change. Values are medians of ten post-GC population measurements. Shared application setup and fixtures are excluded.',
  table(['Active instance', ...Object.values(names)], summary),
  '## Production reference',
  'Use CA minimal for comparisons with the other stores. The last column below estimates the additional KiB per instance for the production configuration, using differences of medians.',
  table(['Active instance', 'Minimal KiB', 'Production KiB', 'Extra KiB'], [0, ...sizes].map(size => {
    const minimal = median(series('minimal', size))
    const production = median(series('ca', size))
    return [label(size), kib(minimal), kib(production), kib(production - minimal)]
  })),
  '## What stays live',
  'Each instance keeps its update handle, current state, one synchronous consumer and latest core snapshot. CA minimal retains the selected use case, Atom, view and a small facade. CA production keeps the full facade. The difference includes controller, initialization and lifetime management costs. Pinia instances share an application root. NgRx instances share an Angular injector and a SignalStore definition.',
  'The Zustand adapter initializes the store with all rows. Its getInitialState() still exposes the original array after replacement. The 10,000-row check found 9,999 row objects shared between the original and current arrays. Keeping both arrays is consistent with the larger retained footprint in this configuration.',
  '## Variation across processes',
  table(['Active instance · path', 'Live count', 'Median bytes', 'Min bytes', 'Max bytes'], details),
  'The range summarizes per-process averages at the largest population. Each process also verifies that all instances still respond individually after the final collection. Small differences depend on the adapter and the engine. These figures exclude mounted UI, startup, native memory and the cost of shared infrastructure.',
  '## Environment',
  [data.cpu, data.platform.join(' '), 'Node ' + data.node, 'V8 ' + data.v8].join(' · '),
  Object.entries(data.dependencies).map(([name, version]) => name + ' ' + version).join(' · '),
  'Production source at `' + data.source + '`' + (data.packagesDirty ? ' with local changes.' : '.'),
  '[Methods](../memory.md#retained-heap-across-stores) · [Raw measurements](bench-retained.json) · [Allocation pressure](bench-allocations.md)',
]
writeFileSync(new URL('bench-retained.md', results), report.join('\n\n') + '\n')
