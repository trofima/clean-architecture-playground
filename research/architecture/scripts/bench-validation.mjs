import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {rmSync, writeFileSync} from 'node:fs'
import {join, relative} from 'node:path'
import {stripVTControlCharacters} from 'node:util'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {root, variants, workspace} from './validation-workspace.mjs'
import {buildClient} from './bundle-build.mjs'
import {clientSize} from './bundle-client.mjs'
import {results} from './production.mjs'

const patches = ['custom', 'valibot'].map(name => join(import.meta.dirname, '../experiments/validation', name + '.patch'))
const git = args => execFileSync('git', args, {cwd: root, encoding: 'utf8'})
const changes = git(['apply', '--numstat', ...patches]).trim().split('\n').map(line => {
  const [added, deleted, path] = line.split('\t')
  const kind = path.endsWith('package.json') ? 'manifest' : /\.(test|spec)\./.test(path) ? 'test' : 'production'
  return {path, pkg: path.split('/')[1], kind, added: Number(added), deleted: Number(deleted)}
})

function tests(cwd) {
  const run = () => stripVTControlCharacters(execFileSync('sh', ['-c', 'npm test 2>&1'], {
    cwd, env: {...process.env, CI: '1'}, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8e6,
  }))
  let log
  try {
    log = run()
  } catch (error) {
    // A cold browser runner may reload while Vite prebundles a new import.
    if (!error.stdout?.includes('optimized dependencies changed. reloading')) throw error
    console.warn('Vite reloaded during prebundling. Repeating the entire suite in', cwd)
    log = run()
  }
  const match = log.match(/(\d+) passing|Tests:?\s+(\d+) passed/)
  if (!match) throw new Error('Missing test summary for ' + cwd + '\n' + log.slice(-800))
  return Number(match[1] ?? match[2])
}

async function measure(dir, browser) {
  const rows = []
  const source = join(dir, 'packages')
  for (const pkg of variants) {
    console.log('Checking', pkg)
    const cwd = join(source, pkg)
    if (pkg === 'core' || (pkg.includes('-example') && !pkg.endsWith('-bp'))) {
      const dep = pkg === 'core' ? 'domain' : 'core'
      const resolved = createRequire(join(cwd, 'package.json')).resolve('@clean-architecture-playground/' + dep)
      assert.equal(resolved, join(source, dep, 'index.js'))
    }
    rmSync(join(cwd, 'node_modules/.vite'), {recursive: true, force: true})
    const row = {pkg, passed: tests(cwd)}
    if (pkg.includes('-example')) {
      const dest = join(dir, 'output', pkg)
      buildClient(pkg, dest, source)
      const {jsGzip, initialGzip} = await clientSize(browser, dest, pkg)
      Object.assign(row, {jsGzip, initialGzip})
      rmSync(dest, {recursive: true})
    }
    rows.push(row)
    console.log(JSON.stringify(row))
  }
  return rows
}

const browser = await chromium.launch()
const dir = workspace()
try {
  const before = await measure(dir, browser)
  git(['apply', '--directory=' + relative(root, dir), ...patches])
  const after = await measure(dir, browser)
  assert.deepEqual(after.map(r => r.passed), before.map(r => r.passed))
  const data = {changes, before, after}
  const {render} = await import('./validation-report.mjs')
  const report = render(data)
  writeFileSync(join(results, 'bench-validation.json'), JSON.stringify(data, null, 2) + '\n')
  writeFileSync(join(results, 'bench-validation.md'), report)
  console.log(report)
} finally {
  await browser.close()
  rmSync(dir, {recursive: true, force: true})
}
