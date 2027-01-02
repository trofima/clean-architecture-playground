import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './browser-client.mjs'
import {paired, summarize} from './browser-report.mjs'

const get = path => fixture(new URL('https://browser.test/api/' + path))

test('paginated orders resolve to the same details and users across requests', () => {
  const {list, total} = get('orders?offset=500&limit=5')
  assert.equal(total, 1000)
  assert.equal(list.length, 5)
  assert.equal(list[0].id, '501')
  assert.deepEqual(list[0], get('orders/501'))
  assert.deepEqual(get('users?ids=501,505'), [get('users/501'), get('users/505')])
  assert.equal(get('users/' + list[4].user).name, 'Customer 0505')
  assert.equal(get('orders?offset=999&limit=10').list.length, 1)
  assert.equal(get('orders/1001'), undefined)
})

const sample = (a, b) => ({ca: {latency: a}, bp: {latency: b}})

test('pair first, then estimate median differences and ratios', () => {
  const summary = paired([sample(100, 99), sample(5, 1), sample(3, 10)], 'latency')
  assert.equal(summary.delta, 1)
  assert.equal(summary.ca.median, 5)
  assert.equal(summary.ca.iqr, 48.5)
  assert.equal(summary.bp.median, 10)
  assert.equal(summary.percent, 100 / 99)
  assert.equal(summary.ci, null)
})

test('missing Event Timing entries drop the whole pair for this metric only', () => {
  const samples = [sample(16, null), sample(null, 32), sample(24, 16)]
  assert.deepEqual(summarize(samples).latency, {n: 1, ca: {median: 24, iqr: 0},
    bp: {median: 16, iqr: 0}, delta: 8, percent: 50, ci: null})
  assert.deepEqual(paired(samples.slice(0, 2), 'latency'), {n: 0})
  assert.equal(paired([sample(1, 0)], 'latency').percent, null)
})

test('bootstrap resamples matched differences and is reproducible', () => {
  const samples = Array.from({length: 30}, (_, i) => sample(i, i + 2))
  assert.deepEqual(paired(samples, 'latency').ci, [-2, -2])
  samples[2] = sample(100, 5)
  assert.deepEqual(paired(samples, 'latency'), paired(samples, 'latency'))
})

test('saved report reconciles with each group of browser measurements', async () => {
  const {readFileSync} = await import('node:fs')
  const {report} = await import('./browser-report.mjs')
  const read = ext => readFileSync(new URL('../results/bench-browser.' + ext, import.meta.url), 'utf8')
  const data = JSON.parse(read('json'))
  const {rates, runs, maxRows} = data.config
  const platforms = ['native', 'react', 'vue', 'angular', 'svelte']
  assert.deepEqual(data.groups.map(g => [g.rate, g.platform]), rates.flatMap(rate => platforms.map(p => [rate, p])))
  for (const {samples, summary} of data.groups) {
    assert.equal(samples.length, runs)
    assert.deepEqual(summary, summarize(samples))
    for (const {ca, bp, order} of samples) {
      assert.deepEqual([...order].sort(), ['bp', 'ca'])
      for (const s of [ca, bp]) {
        for (const key of ['fcp', 'timeToList', 'startupScript', 'openOrder', 'openScript', 'typingScript'])
          assert.ok(s[key] > 0, key)
        for (const n of [10, 50, 100, 500].filter(n => n <= maxRows)) {
          assert.ok(s['pagination' + n] > 0)
          assert.ok(s['paginationScript' + n] >= 0)
        }
        assert.equal(s.typingLatency === null, s.observedKeys === 0)
        assert.equal(s.labInp, Math.max(s.typingLatency, s.clickLatency) || null)
      }
    }
  }
  assert.equal(read('md'), report(data))
})
