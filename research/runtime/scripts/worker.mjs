import {Bench} from 'tinybench'
import assert from 'node:assert/strict'

const [name, config, suite] = process.argv.slice(2)
const {makeTask} = await import(suite === 'stores' ? './stores/tasks.mjs' : './paths.mjs')
const {warmupTime, time, singleTime, batchSize} = JSON.parse(config)
let last
let deliveries = 0
const step = await makeTask(name, value => {
  last = value
  deliveries++
})
const batch = () => {
  for (let i = 0; i < batchSize; i++) step()
}

function measure(fn, warmupTime, time, retainSamples) {
  const bench = new Bench({warmupTime, time, retainSamples, throws: true})
  bench.add(name, fn, {async: false})
  bench.runSync()
  return bench.results[0].latency
}

const before = process.cpuUsage()
const start = performance.now()
const batches = measure(batch, warmupTime, time, false)
const wallMs = performance.now() - start
const cpu = process.cpuUsage(before)
const cpuMs = (cpu.user + cpu.system) / 1000
const {samples, samplesCount, mean, p50, p99} = measure(step, 100, singleTime, true)
assert.ok(last && deliveries >= batches.samplesCount * batchSize + samplesCount)
const p95 = samples[Math.ceil(samplesCount * 0.95) - 1]
assert.ok(p50 <= p95 && p95 <= p99)
console.log(JSON.stringify({name, wallMs, cpuMs, batches: batches.samplesCount, batchMean: batches.mean * 1000 / batchSize,
  samples: samplesCount, mean: mean * 1000, median: p50 * 1000, p95: p95 * 1000, p99: p99 * 1000}))
