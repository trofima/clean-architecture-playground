import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {table} from '../statistics.mjs'
import {cases, forms, edits} from './cases.mjs'
import {sizes} from '../paths.mjs'

const results = new URL('../../results/', import.meta.url)
const load = name => JSON.parse(readFileSync(new URL(name + '.json', results)))
const data = load('bench-memory')
const layers = load('bench-layers')
const stores = load('bench-stores')
const key = task => [task.kind, task.path, task.size].join('-')
assert.equal(data.rounds.length, 10)
for (const round of data.rounds) {
  assert.deepEqual(round.map(key).sort(), cases.map(key).sort())
  for (const row of round) {
    if (row.kind === 'edit') {
      assert.equal(row.operations, 100000)
      assert.ok(row.allocated > 0 && row.allocated / row.operations === row.bytesEach)
    } else {
      assert.deepEqual(row.samples.map(x => x.count), row.counts)
      for (const point of row.samples) assert.equal((point.heap - row.baseline) / point.count, point.bytesEach)
    }
  }
}

const median = values => {
  const sorted = values.toSorted((a, b) => a - b)
  return (sorted[4] + sorted[5]) / 2
}
const series = (kind, path, size) => data.rounds.map(round =>
  round.find(row => key(row) === key({kind, path, size})))
const retained = (path, size) => series(size ? 'list' : 'form', path, size).map(row => row.samples.at(-1).bytesEach)
const kib = bytes => (bytes / 1024).toFixed(2)
const names = {
  entity: 'Edited entity', emptyFacade: 'Facade before loading', loadedFacade: 'Loaded facade before subscribing',
  direct: 'Direct core', controller: 'CA core', atom: 'Atom with direct projection',
  directUI: 'Direct with native presenter', controllerUI: 'CA with native presenter',
}
const formRows = forms.map(path => {
  const values = retained(path)
  return [names[path], kib(median(values)), Math.round(median(values)), Math.round(Math.min(...values)), Math.round(Math.max(...values))]
})
const listRows = sizes.map(n => {
  const [direct, ca, ui] = ['direct', 'controller', 'controllerUI'].map(path => median(retained(path, n)))
  return [n, kib(direct), kib(ca), kib(ca - direct), kib(ui), (ca / n).toFixed(1)]
})
const editRows = edits.map(path => {
  const rows = series('edit', path)
  const stat = field => median(rows.map(row => row[field]))
  return [names[path], Math.round(stat('bytesEach')), (stat('allocated') / 2 ** 20).toFixed(2),
    stat('minor'), stat('major'), stat('gcMs').toFixed(2)]
})
function timing(study, path) {
  const values = study.rounds.map(round => round.find(row => row.name === path).batchMean)
  return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(3)
}
const timingRows = sizes.map(n => [n, timing(layers, 'direct-' + n), timing(layers, 'event-' + n),
  ...['minimal', 'ca', 'zustand', 'pinia', 'ngrx'].map(path => timing(stores, path + '-' + n))])
const extra = path => kib(median(retained('controller' + path)) - median(retained('direct' + path)))
const report = [
  '# Memory and scaling of order state',
  'An active edited form retained about **' + extra('') + ' KiB more** through CA than the direct core path. Including the same native presenter on both sides, the difference was **' + extra('UI') + ' KiB**. These estimates include the live facade, controller, subscription and associated state.',
  '## Retained heap per form',
  table(['Configuration', 'Median KiB', 'Median bytes', 'Min bytes', 'Max bytes'], formRows),
  'Each estimate divides post-GC heap growth by 10,000 retained instances. The range spans ten fresh processes. The direct cases retain state and the latest output. Facade-only cases show separate lifecycle stages. The rows are independent measurements and should not be added.',
  '## Retained heap per list',
  table(['Orders', 'Direct KiB', 'CA core KiB', 'Extra KiB', 'CA with native presenter KiB', 'CA core bytes/row'], listRows),
  'Extra KiB is the difference of the two core medians per list. The last column includes fixed per-list costs. The native presenter retains a formatted row for each order alongside the core list. Shared source strings and fixtures are excluded. At 10,000 rows only ten lists fit the sampling budget, making small differences less precise.',
  '## Allocation pressure during 100,000 address edits',
  table(['Path', 'Bytes/edit', 'Total MiB', 'Minor GCs', 'Major GCs', 'GC duration ms'], editRows),
  'Medians across ten processes. Total MiB counts cumulative V8 allocations, including reclaimed objects. GC durations sum observed events during the loop. No forced collections occur inside the loop.',
  '## Time to update the middle order',
  table(['Orders', 'Q1 direct µs', 'Q1 CA production µs', 'Q2 CA minimal µs', 'Q2 CA production µs', 'Zustand µs', 'Pinia µs', 'NgRx Signals µs'], timingRows),
  'These means come from the earlier [layer](bench-layers.md) and [store](bench-stores.md) experiments. The two CA production columns are independent runs. Q2 uses CA minimal for comparison with the other stores. Within Q1, both paths perform the same list scans and immutable replacement. Q2 uses different implementations. The memory experiment does not retime these paths.',
  '## Environment',
  [data.cpu, data.platform.join(' '), 'Node ' + data.node, 'V8 ' + data.v8].join(' · '),
  'Memory source `' + data.source + '`' + (data.packagesDirty ? ' with local package changes.' : '.') +
    ' Timing revisions Q1 `' + layers.source.slice(0, 7) + '` and Q2 `' + stores.source.slice(0, 7) + '`.',
  '[Allocation comparison across stores](bench-allocations.md) · [Method and limitations](../memory.md) · [Raw measurements](bench-memory.json)',
]
writeFileSync(new URL('bench-memory.md', results), report.join('\n\n') + '\n')
