import {appendFileSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {cpus, tmpdir} from 'node:os'
import {join} from 'node:path'
import {parseArgs} from 'node:util'
import {chromium} from 'playwright'
import {platforms} from '../../architecture/scripts/production.mjs'
import {buildClient} from '../../architecture/scripts/bundle-build.mjs'
import {client, measure} from './browser-client.mjs'
import {randomSource, report, summarize} from './browser-report.mjs'

const {values} = parseArgs({options: {
  runs: {type: 'string', default: '30'}, warmups: {type: 'string', default: '3'},
  rows: {type: 'string', default: '500'}, cpu: {type: 'string', default: '1,4'},
}})
const config = {runs: Number(values.runs), warmups: Number(values.warmups), maxRows: Number(values.rows),
  rates: values.cpu.split(',').map(Number), seed: 20270102}
if (!Number.isSafeInteger(config.runs) || config.runs < 1 || !Number.isSafeInteger(config.warmups) ||
    config.warmups < 0 || ![10, 50, 100, 500].includes(config.maxRows) ||
    !['1', '4', '1,4'].includes(values.cpu)) throw Error('Expected --runs N --warmups N --rows 10|50|100|500 --cpu 1|4|1,4')

const random = randomSource(config.seed)
const tmp = mkdtempSync(join(tmpdir(), 'bench-browser-'))
const web = platforms.filter(p => p !== 'react-native')
let browser
try {
  const clients = {}
  for (const platform of web) {
    clients[platform] = {}
    for (const variant of ['ca', 'bp']) {
      const pkg = platform + '-example' + (variant === 'bp' ? '-bp' : '')
      const dir = join(tmp, pkg)
      buildClient(pkg, dir)
      clients[platform][variant] = client(dir, platform)
    }
  }
  browser = await chromium.launch()
  const data = {config, chromium: browser.version(), node: process.version, cpu: cpus()[0].model, groups: []}
  for (const rate of config.rates) for (const platform of web) {
    const samples = []
    for (let i = -config.warmups; i < config.runs; i++) {
      const order = random() < 0.5 ? ['ca', 'bp'] : ['bp', 'ca']
      const pair = {order}
      for (const variant of order) {
        console.log(platform, rate, i < 0 ? 'warmup' : 'run', i < 0 ? i + config.warmups + 1 : i + 1, variant)
        pair[variant] = await measure(browser, clients[platform][variant], rate, config.maxRows)
      }
      if (i >= 0) samples.push(pair)
      if (process.env.BENCH_CHECKPOINT) {
        appendFileSync(process.env.BENCH_CHECKPOINT, JSON.stringify({platform, rate, i, pair}) + '\n')
      }
    }
    data.groups.push({platform, rate, samples, summary: summarize(samples)})
  }
  const output = join(import.meta.dirname, '../results/bench-browser')
  writeFileSync(output + '.json', JSON.stringify(data, null, 2) + '\n')
  writeFileSync(output + '.md', report(data))
} finally {
  await browser?.close()
  rmSync(tmp, {recursive: true, force: true})
}
