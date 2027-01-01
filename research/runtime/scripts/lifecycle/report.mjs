import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {table} from '../statistics.mjs'

const results = new URL('../../results/', import.meta.url)
const data = JSON.parse(readFileSync(new URL('bench-lifecycle.json', results)))
const {config, rounds} = data
const names = {
  edit: 'Edit and dispose', 'order-load': 'Pending order load', save: 'Pending save',
  list: 'List and dispose', 'list-load': 'Pending list load', refresh: 'Open list refresh',
}
const scenarios = Object.keys(names)
assert.equal(rounds.length, 10)
assert.equal(config.batch, 1000)
for (const round of rounds) {
  assert.deepEqual(round.map(row => row.scenario).sort(), scenarios.toSorted())
  for (const {scenario, heap, survivors, sampled, remaining} of round) {
    const n = config.batches[scenario]
    assert.equal(heap.length, n + 1)
    assert.ok(heap.every(x => Number.isFinite(x) && x > 0))
    assert.equal(survivors.length, n + 1)
    assert.ok(Object.keys(sampled).length > 0)
    for (const count of Object.values(sampled)) assert.equal(count, n * config.batch / config.stride)
    assert.equal(survivors.at(-1), sum(Object.values(remaining)))
  }
}
function sum(xs) {
  return xs.reduce((a, b) => a + b, 0)
}
const rows = scenario => rounds.map(round => round.find(row => row.scenario === scenario))
const median = xs => {
  const values = xs.toSorted((a, b) => a - b)
  return ((values[4] + values[5]) / 2048).toFixed(1)
}
const delta = (scenario, from, to) => median(rows(scenario).map(({heap}) => heap[to] - heap[from]))
const checks = scenarios.map(scenario => {
  const runs = rows(scenario)
  return [names[scenario], config.batches[scenario] * config.batch,
    sum(runs.map(run => sum(Object.values(run.sampled)))),
    Math.max(...runs.flatMap(run => run.survivors)), sum(runs.map(run => run.survivors.at(-1)))]
})
const points = [0, 1, 2, 5, 10]
const extended = [10, 20, 40, 50, 60, 80, 100]
const levels = (scenario, steps) => steps.map(i => median(rows(scenario).map(row => row.heap[i])))
const labels = steps => steps.map(i => i ? i + 'k' : 'Start')
const survivors = sum(checks.map(row => row[4]))
const report = `# Does order state remain reachable after teardown?

[Method](../lifecycle.md) · [Raw measurements](bench-lifecycle.json) · [Worker](../scripts/lifecycle/worker.mjs)

Across ten processes per scenario, **${survivors} of ${sum(checks.map(row => row[2])).toLocaleString('en-US')} sampled objects remained reachable through the probes at the final checkpoint**. Every process detected a deliberately retained event listener and observed its collection after removal.

${table(['Scenario', 'Cycles per run', 'Objects sampled across runs', 'Peak survivors at any check in one run', 'Final survivors across runs'], checks)}

All lifecycle assertions passed. Pending reads received an abort signal. Each late save emitted one event without closing the screen. Each disposed list released its event subscription.

## Post-GC heap in KiB

Each column shows the median across ten fresh Node processes. The final column takes the median of within-process changes. Start follows ${config.warmup} warm-up cycles.

${table(['Scenario', ...labels(points), '5k to 10k change'], scenarios.map(s => [names[s], ...levels(s, points), delta(s, 5, 10)]))}

### Extended refresh of one open list

${table([...labels(extended), '50k to 100k change'], [[...levels('refresh', extended), delta('refresh', 50, 100)]])}

The current list remains live throughout. Probes track replaced rows and their cached Angular presentation objects. Heap totals include engine and benchmark overhead. Collection of sampled objects cannot rule out leaks elsewhere or during requests that never settle.

Node ${data.node}, V8 ${data.v8}, ${data.cpu}, ${data.platform.join(' ')}. Source \`${data.source}\` with ${data.packagesDirty ? 'local package changes' : 'clean packages'}.
`
writeFileSync(new URL('bench-lifecycle.md', results), report)
console.log(report)
