import {deepStrictEqual} from 'node:assert'
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {version as esbuild} from 'esbuild'
import {chromium} from 'playwright'
import {packages, platforms, results} from './production.mjs'
import {slices} from './bundle-esbuild.mjs'
import {buildClient} from './bundle-build.mjs'
import {clientSize} from './bundle-client.mjs'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
function installed(pkg) {
  const manifest = join(packages, pkg, 'package.json')
  const require = createRequire(manifest)
  const {dependencies, devDependencies} = read(manifest)
  const deps = Object.keys({...dependencies, ...devDependencies})
    .filter(name => !name.startsWith('@clean-architecture-playground/') &&
      (dependencies?.[name] || ['vite', '@angular/cli', '@angular/build', '@sveltejs/adapter-static'].includes(name)))
  return Object.fromEntries(deps.sort().map(name => {
    const path = require.resolve.paths(name).map(dir => join(dir, name, 'package.json')).find(existsSync)
    if (!path) throw new Error('Missing ' + name + ' for ' + pkg)
    return [name, read(path).version]
  }))
}

const {libraries, external, core} = slices()
const pairs = []
const browser = await chromium.launch()
const tools = {node: process.version, esbuild, chromium: browser.version(), playwright: createRequire(import.meta.url)('playwright/package.json').version}
const tmp = mkdtempSync(join(tmpdir(), 'bench-bundle-'))
async function collect(pkg) {
  const dir = join(tmp, pkg)
  const versions = installed(pkg)
  buildClient(pkg, dir)
  return {...await clientSize(browser, dir, pkg), versions}
}
try {
  for (const platform of platforms) {
    const ca = await collect(platform + '-example')
    const bp = await collect(platform + '-example-bp')
    if (platform === 'react-native') {
      const chunks = app => app.files.map(f => f.path.replace(/-[a-f0-9]{32}\.js$/, '.js')).sort()
      deepStrictEqual(chunks(ca), chunks(bp), 'Expo Web chunk sets differ')
    }
    const delta = ca.jsGzip - bp.jsGzip
    pairs.push({platform, ca, bp, delta, deltaPercent: 100 * delta / bp.jsGzip,
      estimatedCorePercent: 100 * core.full.gzip / ca.jsGzip})
  }
} finally {
  await browser.close()
  rmSync(tmp, {recursive: true, force: true})
}

const kb = bytes => (bytes / 1024).toFixed(2)
const pct = n => n.toFixed(2) + '%'
const row = cells => '| ' + cells.join(' | ') + ' |'
const sizes = entry => [entry.raw, entry.min, entry.gzip].map(kb)
const report = `# Client bundle size

All sizes in KiB (1,024 bytes). Gzip uses level 9 on each file separately. See the [method](../README.md#client-bundle-size) and [exact bytes, exports, versions and chunks](bench-bundle.json).

## A. Selected library exports

Browser ESM with esbuild ${esbuild}. Rows are separate builds and can share code. React CA uses query-core behind the HTTP stores for caching and retries.

| Group | Package | Version | Raw | Min | Gzip |
| --- | --- | --- | ---: | ---: | ---: |
${libraries.map(l => row([l.group, l.spec, l.version, ...sizes(l)])).join('\n')}

## B. Core and domain

| Core entry | Raw | Min | Gzip |
| --- | ---: | ---: | ---: |
${row(['Own logic, utilities and Valibot external', ...sizes(core.own)])}
${row(['Full core including dependencies', ...sizes(core.full)])}

## C. Production clients

Initial JS includes the chunks requested when opening the order list. Total JS includes lazy chunks. React Native uses Expo Web.

| Platform | Variant | JS min | JS gzip | Initial JS gzip | CSS gzip | JS + CSS gzip |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
${pairs.flatMap(({platform, ca, bp}) => [ca, bp].map(app => row([platform, app === ca ? 'CA' : 'BP',
    ...[app.jsMin, app.jsGzip, app.initialGzip, app.cssGzip, app.totalGzip].map(kb)]))).join('\n')}

### Total JS gzip comparison

Negative deltas mean CA is smaller. Estimated core share divides standalone full-core gzip by CA JS gzip. Compression and tree shaking make this an approximation.

| Platform | CA − BP (KiB) | Change vs BP | Estimated core share |
| --- | ---: | ---: | ---: |
${pairs.map(p => row([p.platform, kb(p.delta), pct(p.deltaPercent), pct(p.estimatedCorePercent)])).join('\n')}
`
writeFileSync(join(results, 'bench-bundle.json'), JSON.stringify({tools, external, libraries, core, pairs}, null, 2) + '\n')
writeFileSync(join(results, 'bench-bundle.md'), report)
process.stdout.write(report)
