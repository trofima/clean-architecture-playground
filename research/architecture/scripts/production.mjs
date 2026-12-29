import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'

export const platforms = ['native', 'react', 'vue', 'angular', 'svelte', 'react-native']
export const packages = join(import.meta.dirname, '../../../packages')
export const results = join(import.meta.dirname, '../results')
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

export function measure() {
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

export function sum(files, layer) {
  return files.reduce((total, f) => total + (!layer || f.layer === layer ? f.loc : 0), 0)
}
