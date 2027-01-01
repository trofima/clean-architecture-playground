import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {cpus, release} from 'node:os'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const env = {NODE_ENV: 'production', TZ: 'UTC', LC_ALL: 'en_US.UTF-8'}
const config = {warmup: 2000, batch: 1000, stride: 100, rounds: 10,
  batches: {edit: 10, 'order-load': 10, save: 10, list: 10, 'list-load': 10, refresh: 100}}
const raw = {
  source: git('rev-parse', 'HEAD'), packagesDirty: Boolean(git('status', '--porcelain', '../../packages')),
  node: process.version, v8: process.versions.v8, cpu: cpus()[0].model,
  platform: [process.platform, release(), process.arch], env, config, rounds: [],
}
for (let i = 0; i < config.rounds; i++) {
  const round = Object.entries(config.batches).map(([scenario, batches]) => {
    const options = {...config, scenario, batches}
    return JSON.parse(execFileSync(process.execPath, [
      '--expose-gc', 'scripts/lifecycle/worker.mjs', JSON.stringify(options),
    ], {encoding: 'utf8', env: {...process.env, ...env}}))
  })
  raw.rounds.push(round)
  console.log('Round', i + 1, 'completed')
}
writeFileSync('results/bench-lifecycle.json', JSON.stringify(raw) + '\n')
