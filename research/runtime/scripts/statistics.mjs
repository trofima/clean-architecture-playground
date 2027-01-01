import assert from 'node:assert/strict'

export function summarize(data, paths) {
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
  return {avg, mean, series, sd, fixed, signed, comparison}
}

export function table(headers, rows) {
  const line = cells => '| ' + cells.join(' | ') + ' |'
  return [line(headers), line(headers.map((_, i) => i ? '---:' : '---')), ...rows.map(line)].join('\n')
}
