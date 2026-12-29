import {execFileSync} from 'node:child_process'
import {cpSync, existsSync, mkdtempSync, renameSync, rmSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname, join} from 'node:path'
import {packages} from './production.mjs'

export function buildClient(pkg, dest, source = packages) {
  const cwd = join(source, pkg)
  const svelte = pkg.startsWith('svelte-')
  const expo = pkg.startsWith('react-native-')
  const out = join(cwd, svelte ? 'build' : 'dist')
  // Preserve the developer's output, including any previous hashed assets.
  const temp = mkdtempSync(join(cwd, '.bench-bundle-'))
  const saved = join(temp, 'previous')
  if (existsSync(out)) renameSync(out, saved)
  try {
    const env = {...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', NG_CLI_ANALYTICS: 'false'}
    const options = {cwd, env, stdio: 'inherit'}
    if (expo) {
      const require = createRequire(join(cwd, 'package.json'))
      const manifest = require.resolve('expo/package.json')
      env.NODE_PATH = [dirname(dirname(manifest)), env.NODE_PATH].filter(Boolean).join(':')
      const cli = join(dirname(manifest), require(manifest).bin.expo)
      execFileSync(process.execPath, [cli, 'export', '--platform', 'web'], options)
    } else {
      execFileSync('npm', ['run', 'build'], options)
    }
    const root = pkg.startsWith('angular-') ? join(out, pkg, 'browser') : out
    cpSync(root, dest, {recursive: true})
  } finally {
    rmSync(out, {recursive: true, force: true})
    if (existsSync(saved)) renameSync(saved, out)
    rmSync(temp, {recursive: true})
  }
}
