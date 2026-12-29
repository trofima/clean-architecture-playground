import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {levelResults} from './level-results.mjs'

const files = process.argv.slice(2)
if (!files.length) files.push(join(import.meta.dirname, '..', 'results', 'bench-pairs.json'))
const ms = seconds => (seconds * 1000).toFixed(1) + 'ms'

for (const file of files) {
  console.log(file)
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const results = data.results ?? levelResults(data)
  for (const result of results) {
    const times = result.measurements.map(m => m.time_wall_clock.value).sort((a, b) => a - b)
    const {mean, median, stddev} = result.summary.time_wall_clock
    const peak = result.summary.memory_peak_resident
    if (peak?.unit !== 'byte' || !Number.isFinite(peak.median)) throw new Error('Missing peak RSS in bytes for ' + result.name)
    const medianMiB = (peak.median / 2 ** 20).toFixed(1)
    const quartile = fraction => times[Math.floor(times.length * fraction)]
    const cv = (100 * stddev / mean).toFixed(1)
    console.log(`${result.name.padEnd(30)} n=${times.length}  median=${ms(median)}  mean=${ms(mean)}  CV=${cv}%  IQR=${ms(quartile(0.75) - quartile(0.25))}  medianPeakRSS=${medianMiB}MiB`)
  }
}
