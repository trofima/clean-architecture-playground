import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync} from 'node:fs'
import {cpus, totalmem, release} from 'node:os'
import {fileURLToPath} from 'node:url'
import {cases, storeCases, liveCases} from './cases.mjs'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const live = process.argv.includes('--live')
const stores = live || process.argv.includes('--stores')
const scenarios = live ? liveCases : stores ? storeCases : cases
const worker = live ? 'scripts/memory/live-worker.mjs' : 'scripts/memory/worker.mjs'
const env = {NODE_ENV: 'production', TZ: 'UTC', LC_ALL: 'en_US.UTF-8'}
const node = (...args) => execFileSync(process.execPath, args, {encoding: 'utf8', env: {...process.env, ...env}})
const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const raw = {
  source: git('rev-parse', 'HEAD'), packagesDirty: Boolean(git('status', '--porcelain', '../../packages')),
  node: process.version, v8: process.versions.v8, icu: process.versions.icu, env,
  cpu: cpus()[0].model, platform: [process.platform, release(), process.arch], ram: totalmem(),
  seed: 7251, rounds: [],
}
if (stores) {
  const modules = ['zustand', 'vue', 'pinia', '@angular/core', '@angular/compiler', '@ngrx/signals', '@borshch/utilities', 'valibot']
  raw.dependencies = Object.fromEntries(modules.map(name =>
    [name, JSON.parse(readFileSync('../../node_modules/' + name + '/package.json')).version]))
}
let seed = raw.seed
function shuffled() {
  const order = scenarios.slice()
  for (let i = order.length - 1; i > 0; i--) {
    seed = (1664525 * seed + 1013904223) >>> 0
    const j = Math.floor(seed / 2 ** 32 * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
console.log(node(stores ? 'scripts/stores/check.mjs' : 'scripts/check.mjs').trim())
for (let round = 1; round <= 10; round++) {
  const rows = shuffled().map(task =>
    JSON.parse(node('--expose-gc', worker, JSON.stringify(task))))
  raw.rounds.push(rows)
  console.log('Round', round, 'verified', rows.length, 'cases')
}
const output = live ? 'bench-retained' : stores ? 'bench-allocations' : 'bench-memory'
writeFileSync('results/' + output + '.json', JSON.stringify(raw, null, 2) + '\n')
