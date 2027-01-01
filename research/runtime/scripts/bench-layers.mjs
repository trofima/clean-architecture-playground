import {execFileSync} from 'node:child_process'
import {writeFileSync, readFileSync} from 'node:fs'
import {cpus, totalmem, release, loadavg} from 'node:os'
import {fileURLToPath} from 'node:url'

const stores = process.argv.includes('--stores')
const refresh = process.argv.includes('--refresh')
const {paths} = refresh ? {paths: ['refresh', 'event', 'cold', 'warm']} : await import(stores ? './stores/tasks.mjs' : './paths.mjs')
const output = refresh ? 'bench-refresh' : stores ? 'bench-stores' : 'bench-layers'
const collectionsOnly = process.argv.includes('--collections')
const destination = 'results/' + output + '.json'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const busy = () => cpus().reduce((sum, {times}) => sum + times.user + times.nice + times.sys + times.irq, 0)
const env = {NODE_ENV: 'production', TZ: 'UTC', LC_ALL: 'en_US.UTF-8'}
const node = (...args) => execFileSync(process.execPath, args, {encoding: 'utf8', env: {...process.env, ...env}})
const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const config = {rounds: 10, warmupTime: 1000, time: 3000, seed: 7251,
  ...(refresh ? {size: 1000} : {batchSize: 32, singleTime: 300})}
const raw = {
  source: git('rev-parse', 'HEAD'), packagesDirty: Boolean(git('status', '--porcelain', '../../packages')),
  node: process.version, v8: process.versions.v8, icu: process.versions.icu, env,
  tinybench: JSON.parse(readFileSync('node_modules/tinybench/package.json')).version,
  cpu: cpus()[0].model, platform: [process.platform, release(), process.arch], ram: totalmem(),
  config, unit: 'microseconds per operation', rounds: [],
}
if (stores) {
  const dependencies = ['zustand', 'vue', 'pinia', '@angular/core', '@angular/compiler', '@ngrx/signals', '@borshch/utilities', 'valibot']
  raw.dependencies = Object.fromEntries(dependencies.map(name =>
    [name, JSON.parse(readFileSync('../../node_modules/' + name + '/package.json')).version]))
}
if (collectionsOnly) {
  if (!stores) throw new Error('--collections requires --stores')
  raw.collectionsOnly = true
}
let seed = config.seed
function shuffled() {
  const order = [...paths]
  for (let i = order.length - 1; i > 0; i--) {
    seed = (1664525 * seed + 1013904223) >>> 0
    const j = Math.floor(seed / 2 ** 32 * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
console.log(node(stores ? 'scripts/stores/check.mjs' : 'scripts/check.mjs').trim())
for (let round = 1; round <= config.rounds; round++) {
  const rows = []
  for (const path of shuffled()) {
    if (collectionsOnly && !/-\d+$/.test(path)) continue
    const start = performance.now()
    const before = busy()
    const worker = refresh ? 'scripts/refresh/worker.mjs' : 'scripts/worker.mjs'
    const row = JSON.parse(node(worker, path, JSON.stringify(config), stores ? 'stores' : 'layers'))
    row.busyCores = (busy() - before) / (performance.now() - start)
    row.load1m = loadavg()[0]
    console.log(round, path, (row.batchMean ?? row.mean).toFixed(4))
    rows.push(row)
  }
  raw.rounds.push(rows)
  if ((!collectionsOnly && !refresh) || round === config.rounds)
    writeFileSync(destination, JSON.stringify(raw, null, 2) + '\n')
}
