import {execFileSync} from 'node:child_process'
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, symlinkSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {packages, platforms} from './production.mjs'

export const root = dirname(packages)
export const variants = ['domain', 'core', ...platforms.flatMap(p => [p + '-example', p + '-example-bp'])]

export function workspace() {
  const dir = mkdtempSync(join(root, '.validation-'))
  const files = execFileSync('git', ['ls-files', '-z', 'package.json', ...variants.map(p => 'packages/' + p)],
    {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean)
  for (const file of files) {
    mkdirSync(dirname(join(dir, file)), {recursive: true})
    copyFileSync(join(root, file), join(dir, file))
  }
  for (const pkg of ['', ...variants.map(p => 'packages/' + p)]) {
    const deps = join(root, pkg, 'node_modules')
    if (!existsSync(deps)) continue
    const target = join(dir, pkg, 'node_modules')
    if (!pkg) symlinkSync(deps, target, 'dir')
    else {
      // Keep Vite caches and generated SvelteKit $app types local to this copy.
      mkdirSync(target, {recursive: true})
      for (const name of readdirSync(deps)) {
        if (name === '$app' || (name.startsWith('.') && name !== '.bin')) continue
        symlinkSync(join(deps, name), join(target, name), 'dir')
      }
    }
  }
  // Resolve the experimental packages before the original workspace links.
  const scope = join(dir, 'packages/node_modules/@clean-architecture-playground')
  mkdirSync(scope, {recursive: true})
  for (const pkg of ['core', 'domain']) symlinkSync(join(dir, 'packages', pkg), join(scope, pkg), 'dir')
  return dir
}
