import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'

const platforms = ['native', 'react', 'vue', 'angular', 'svelte', 'react-native']
const packages = join(import.meta.dirname, '../../../packages')
const results = join(import.meta.dirname, '../results')
const ignored = new Set(['node_modules', 'dist', '.svelte-kit', '.angular', 'coverage', 'alternatives',
  '__bench__', 'test', 'tests', '__tests__', 'testing', 'mocks', '__mocks__', 'fixtures', '__fixtures__'])

function* sources(pkg, dir) {
  for (const entry of readdirSync(join(packages, pkg, dir), {withFileTypes: true})) {
    const path = dir + '/' + entry.name
    if (entry.isDirectory() && !ignored.has(entry.name)) yield* sources(pkg, path)
    if (!entry.isFile() || /(\.(test|spec)\.|\.d\.ts$|routeTree\.gen\.ts$|test-(fixtures|setup|providers)|vitest\.setup|\b(mocks?|fixtures?)\.)/.test(entry.name)) continue
    if (/\.(jsx?|tsx?|vue|svelte)$/.test(path) || (pkg.startsWith('angular-') && path.startsWith('src/app/') && path.endsWith('.html'))) yield path
  }
}

function stripStyles(path, source) {
  if (/\.(vue|svelte)$/.test(path)) return source.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  // Match standalone declarations in these Angular, Lit and React Native examples.
  return source
    .replace(/^[ \t]*styles: `[^`]*`,?[ \t]*$/gm, '')
    .replace(/^[ \t]*(?:export const \w+|static override styles) = css`[^`]*`;?[ \t]*$/gm, '')
    .replace(/^const styles = StyleSheet\.create\(\{[\s\S]*?^\}\);?[ \t]*$/gm, '')
}

function layer(pkg, path, source) {
  if (pkg === 'core' || pkg === 'domain') return 'shared'
  if (pkg.endsWith('-bp')) return 'bp'
  if (/\/presenter\.[jt]s$/.test(path)) return 'presenters'
  if (path === 'src/main.tsx' || path === 'src/router.tsx') return 'glue'
  if (/\.(html|jsx|tsx|vue|svelte)$/.test(path) || /@Component\s*\(|extends LitElement\b/.test(source)
    || path.endsWith('/view.js') || path === 'src/common/page.js') return 'ui'
  return 'glue'
}

function measure() {
  const temp = mkdtempSync(join(tmpdir(), 'bench-crr-'))
  const files = []
  try {
    for (const pkg of ['domain', 'core', ...platforms.flatMap(p => [p + '-example', p + '-example-bp'])]) {
      const dirs = ['src']
      if (existsSync(join(packages, pkg, 'app'))) dirs.push('app')
      for (const dir of dirs) {
        for (const path of sources(pkg, dir)) {
          const name = pkg + '/' + path
          const source = stripStyles(path, readFileSync(join(packages, name), 'utf8'))
          mkdirSync(dirname(join(temp, name)), {recursive: true})
          writeFileSync(join(temp, name), source)
          files.push({name, layer: layer(pkg, path, source)})
        }
      }
    }
    const counts = JSON.parse(execFileSync('cloc', ['.', '--skip-uniqueness', '--by-file', '--json', '--quiet'], {cwd: temp, encoding: 'utf8'}))
    for (const file of files) {
      file.loc = counts['./' + file.name]?.code
      if (!Number.isInteger(file.loc)) throw new Error('Missing cloc result for ' + file.name)
    }
    if (sum(files) !== counts.SUM.code) throw new Error('Inconsistent cloc total')
    return {cloc: counts.header.cloc_version, files: files.sort((a, b) => a.name.localeCompare(b.name, 'en'))}
  } finally {
    rmSync(temp, {recursive: true, force: true})
  }
}

function sum(files, layer) {
  return files.reduce((total, f) => total + (!layer || f.layer === layer ? f.loc : 0), 0)
}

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
