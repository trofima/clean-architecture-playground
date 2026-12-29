import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {measure, platforms, results, sum} from './production.mjs'

const {cloc, files} = measure()
const packageFiles = pkg => files.filter(f => f.name.startsWith(pkg + '/'))
const domain = sum(packageFiles('domain'))
const core = sum(packageFiles('core'))
const shared = domain + core
const pct = ratio => (100 * ratio).toFixed(1) + '%'
let caTotal = shared, bpTotal = 0, crrSum = 0
const rows = platforms.map(platform => {
  const adapter = packageFiles(platform + '-example')
  const a = sum(adapter), bp = sum(packageFiles(platform + '-example-bp'))
  const presenters = sum(adapter, 'presenters'), glue = sum(adapter, 'glue'), ui = sum(adapter, 'ui')
  if (!domain || !core || !a || !bp || a !== presenters + glue + ui) throw new Error('Invalid totals for ' + platform)
  const crr = shared / (shared + a)
  caTotal += a
  bpTotal += bp
  crrSum += crr
  return '| ' + [platform, a, presenters, glue, ui, bp, pct(crr), pct(1 - crr), pct(shared / (shared + presenters + glue))].join(' | ') + ' |'
})

const report = `# Production code reuse

Shared code (S) is **${shared} LOC** across domain (${domain}) and core (${core}). Counts use cloc ${cloc}. See the [method](../README.md) and [file breakdown](bench-crr.json).

| Platform | Adapter | Presenters | Glue | UI | BP | CRR | M | CRR excluding UI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

Mean CRR across platforms is **${pct(crrSum / platforms.length)}**.

Counting shared code once gives **${caTotal} LOC** for CA and **${bpTotal} LOC** for BP across all six platforms. **R₆ = ${pct(1 - caTotal / bpTotal)}**.
`
writeFileSync(join(results, 'bench-crr.json'), JSON.stringify({cloc, files}, null, 2) + '\n')
writeFileSync(join(results, 'bench-crr.md'), report)
process.stdout.write(report)
