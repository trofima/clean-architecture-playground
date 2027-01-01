import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {table} from '../statistics.mjs'

const results = new URL('../../results/', import.meta.url)
const data = JSON.parse(readFileSync(new URL('bench-refresh.json', results)))
const labels = {
  refresh: 'Full refresh through presenter',
  event: 'Saved event through presenter',
  cold: 'Presenter with 1,000 new rows',
  warm: 'Presenter with one new row',
}
const names = Object.keys(labels)
const {rounds, config} = data
assert.equal(config.size, 1000)
assert.equal(rounds.length, 10)
for (const round of rounds) {
  assert.deepEqual(round.map(row => row.name).sort(), names.toSorted())
  for (const row of round) {
    for (const key of ['samples', 'mean', 'median', 'p95', 'p99'])
      assert.ok(Number.isFinite(row[key]) && row[key] > 0)
    assert.ok(row.median <= row.p95 && row.p95 <= row.p99)
  }
}
const series = (name, field) => rounds.map(round => round.find(row => row.name === name)[field])
const mean = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length
const fixed = x => x.toFixed(2)
const timings = names.map(name => [labels[name],
  ...['mean', 'median', 'p95', 'p99'].map(key => fixed(mean(series(name, key))))])

function compare(label, baseline, target) {
  const base = series(baseline, 'mean')
  const next = series(target, 'mean')
  const changes = next.map((x, i) => x - base[i])
  const delta = mean(changes)
  const margin = 2.262157 * Math.sqrt(mean(changes.map(x => (x - delta) ** 2)) / 9)
  return [label, fixed(delta), '[' + fixed(delta - margin) + ', ' + fixed(delta + margin) + ']',
    (100 * delta / mean(base)).toFixed(1) + '%']
}

const report = `# Updating one order in a 1,000-row list

[Method](../refresh.md) · [Raw rounds](bench-refresh.json) · [Worker](../scripts/refresh/worker.mjs)

## Latency in microseconds per operation

Each column averages ten process-level statistics with equal weight. Percentiles describe individual calls within a process.

${table(['Path', 'Mean', 'Median', 'p95', 'p99'], timings)}

## Paired differences in mean latency

${table(['Comparison', 'Change (µs)', 'Approximate 95% CI (µs)', 'Relative change'], [
    compare('Saved event minus refresh', 'refresh', 'event'),
    compare('Warm minus cold presenter', 'cold', 'warm'),
  ])}

The saved event updates one known status locally. Refresh reloads and validates the whole list, publishes a loading state and then presents all the replacement rows. These operations have different responsibilities.

The presenter comparison holds row values and formatting logic constant. The warm input reuses 999 source objects and all 999 corresponding formatted items. Both inputs still require traversing 1,000 entries. The measurements exclude network delay, Angular change detection and browser rendering.

Node ${data.node}, V8 ${data.v8}, Tinybench ${data.tinybench}, ${data.cpu}, ${data.platform.join(' ')}. Source \`${data.source}\` with ${data.packagesDirty ? 'local package changes' : 'clean packages'}.
`
writeFileSync(new URL('bench-refresh.md', results), report)
console.log(report)
