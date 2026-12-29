import {execFileSync} from 'node:child_process'
import {renameSync, rmSync} from 'node:fs'
import {join} from 'node:path'

export const root = join(import.meta.dirname, '..', '..', '..')

export function benchmark(name, cases, {warmup = 1, runs = 5} = {}) {
  const smoke = process.argv.includes('--smoke')
  const report = join(root, 'research', 'tests', 'results', 'bench-' + name + '.json')
  const pending = report + '.' + process.pid + '.tmp'
  const options = smoke
    ? ['--runs', '1', '--show-output']
    : ['--warmup', String(warmup), '--runs', String(runs), '--export-json', pending]
  const commands = cases.flatMap(([label, command]) => ['-n', label, command])
  try {
    execFileSync('hyperfine', ['-S', ...options, ...commands], {cwd: root, stdio: 'inherit'})
    if (!smoke) renameSync(pending, report)
  } finally {
    if (!smoke) rmSync(pending, {force: true})
  }
}
