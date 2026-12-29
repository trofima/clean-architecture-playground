import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

const packages = join(import.meta.dirname, '..', '..', '..', 'packages')
const ignored = new Set(['node_modules', 'dist', '.svelte-kit', '.angular', 'coverage', '__bench__', 'alternatives'])
const frameworks = ['native', 'react', 'vue', 'angular', 'svelte', 'react-native']

function* sources(dir) {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const file = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) yield* sources(file)
    } else if (entry.isFile() && /\.(js|ts|jsx|tsx|vue|svelte)$/.test(entry.name)
      && !/(\.d\.ts|routeTree\.gen\.ts)$/.test(entry.name)) {
      yield file
    }
  }
}

function measure(name) {
  const root = join(packages, name)
  const files = [...sources(join(root, 'src'))]
  for (const dir of ['app', 'test']) {
    if (existsSync(join(root, dir))) files.push(...sources(join(root, dir)))
  }
  for (const setup of ['test-setup.js', 'vitest.setup.ts']) {
    if (existsSync(join(root, setup))) files.push(join(root, setup))
  }

  const result = {prod: 0, test: 0, fixtures: 0, files: 0, preamble: 0}
  for (const file of files) {
    const path = file.slice(root.length + 1).replaceAll('\\', '/')
    // Approximate physical LOC, using the same comment heuristic across packages.
    const lines = readFileSync(file, 'utf8').split('\n').map(line => line.trim())
      .filter(line => line && !/^(\/\/|\/\*|\*)/.test(line))
    if (/\.(test|spec)\.[^.]+$/.test(path)) {
      result.test += lines.length
      result.files++
      const first = lines.findIndex(line => /^(it|test)(\.(only|skip|each))?\s*\(/.test(line))
      if (first < 0) throw new Error('No test declaration found in ' + file)
      result.preamble += first
    } else if (/(^|\/)(test|testing|mocks|__mocks__)\/|test-fixtures|test-setup|test-providers|vitest\.setup/.test(path)) {
      result.fixtures += lines.length
    } else {
      result.prod += lines.length
    }
  }
  return result
}

function row(name, ...parts) {
  const sum = key => parts.reduce((total, part) => total + part[key], 0)
  const prod = sum('prod'), test = sum('test'), fixtures = sum('fixtures'), files = sum('files')
  const ratio = value => prod ? (value / prod).toFixed(2) : '-'
  return {name, prod, test, fixtures, 'T+F': test + fixtures, 'T/P': ratio(test),
    '(T+F)/P': ratio(test + fixtures), files, avgPreambleLOC: files ? (sum('preamble') / files).toFixed(1) : '-'}
}

const shared = [measure('domain'), measure('core')]
const ca = frameworks.map(f => measure(f + '-example'))
const bp = frameworks.map(f => measure(f + '-example-bp'))
console.log('Individual packages')
console.table([row('domain', shared[0]), row('core', shared[1]), ...frameworks.flatMap((f, i) =>
  [row(f + '-example', ca[i]), row(f + '-example-bp', bp[i])])])
console.log('Standalone apps (CA includes domain and core) and combined totals (shared code counted once)')
console.table([...frameworks.flatMap((f, i) => [row(f + ' CA', ...shared, ca[i]), row(f + ' BP', bp[i])]),
  row('All CA', ...shared, ...ca), row('All BP', ...bp)])
