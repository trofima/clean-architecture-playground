import {execFileSync} from 'node:child_process'
import {mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {root} from './hyperfine.mjs'

const smoke = process.argv.includes('--smoke')
const warmups = smoke ? 0 : 2
const runs = smoke ? 1 : 10
const sizes = smoke ? [10] : [10, 100, 500, 1000]
const cwd = join(root, 'packages/react-example')
const tmp = mkdtempSync(join(tmpdir(), 'order-levels-'))
const sample = join(tmp, 'sample.json')
const report = join(root, 'research/tests/results/bench-levels.json')
const measurements = []
let metadata

try {
  for (const count of sizes) {
    for (let round = -warmups; round < runs; round++) {
      // Alternate the first level to balance short-term changes in machine load.
      const levels = round % 2 ? ['component', 'unit'] : ['unit', 'component']
      for (const level of levels) {
        const command = `BENCH_LEVEL=${level} BENCH_COUNT=${count} ../../node_modules/.bin/vitest run --config bench/vitest.config.ts`
        execFileSync('hyperfine', ['-S', '--runs', '1', '--export-json', sample,
          ...(smoke ? ['--show-output'] : []), command], {cwd, stdio: smoke ? 'inherit' : ['ignore', 'ignore', 'inherit']})
        const data = JSON.parse(readFileSync(sample, 'utf8'))
        metadata ??= data.metadata
        const m = data.results[0].measurements[0]
        if (m.exit_code !== 0 || m.time_wall_clock.unit !== 'second' || m.memory_peak_resident.unit !== 'byte')
          throw new Error('Unexpected measurement for ' + command)
        if (round >= 0) measurements.push({count, level, round: round + 1, ...m})
      }
      console.log(`${count} tests per level: ${round < 0 ? 'warmup ' + (round + warmups + 1) : 'round ' + (round + 1) + '/' + runs}`)
    }
  }
  if (!smoke) {
    const pending = report + '.' + process.pid + '.tmp'
    writeFileSync(pending, JSON.stringify({metadata, warmups, runs, sizes, measurements}, null, 2) + '\n')
    renameSync(pending, report)
  }
} finally {
  rmSync(tmp, {recursive: true, force: true})
}
