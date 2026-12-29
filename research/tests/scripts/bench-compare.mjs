import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const file = process.argv[2] ?? join(import.meta.dirname, '..', 'results', 'bench-pairs.json')
const {results} = JSON.parse(readFileSync(file, 'utf8'))
const byName = new Map(results.map(result => [result.name, result]))
const runs = byName.get('core+domain')?.measurements.length

function metrics(label) {
  const result = byName.get(label)
  if (!runs || result?.measurements.length !== runs || result.measurements.some(m => m.exit_code !== 0)) {
    throw new Error('Missing, inconsistent or failed measurements for ' + label)
  }
  const {time_wall_clock: time, memory_peak_resident: memory} = result.summary
  if (time?.unit !== 'second' || memory?.unit !== 'byte' || !(time.median > 0 && memory.median > 0)) {
    throw new Error('Expected positive wall time in seconds and peak RSS in bytes for ' + label)
  }
  return {ms: time.median * 1000, mib: memory.median / 2 ** 20}
}

const frameworks = {native: 'Native', react: 'React', vue: 'Vue', angular: 'Angular', svelte: 'Svelte', rn: 'React Native'}
const rows = Object.entries(frameworks).map(([key, name]) => {
  const ca = metrics(key + ' (CA)')
  const bp = metrics(key + ' (BP)')
  const speedup = bp.ms / ca.ms
  const reduction = 100 * (1 - ca.mib / bp.mib)
  return `| ${name} | ${ca.ms.toFixed(1)} | ${bp.ms.toFixed(1)} | ${speedup.toFixed(2)}× | ${ca.mib.toFixed(1)} | ${bp.mib.toFixed(1)} | ${reduction.toFixed(1)}% |`
})

console.log(`# Test suite performance

Medians across ${runs} measured runs per case. CA includes domain and core tests. BP runs the app suite alone.

| Framework | CA (ms) | BP (ms) | CA speedup | CA peak RSS (MiB) | BP peak RSS (MiB) | CA RAM reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

Speedup divides BP time by CA time. RAM reduction is relative to BP. Both use unrounded medians.
Peak RSS is the peak resident memory Hyperfine recorded for each run. These figures describe the tested suites and their runners.`)
