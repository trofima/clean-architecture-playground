import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'

export const gzip = bytes => gzipSync(bytes, {level: 9}).length

// Serve only this build from memory. Intercept the API to make the cold
// landing route deterministic without starting a backend or a local server.
export async function clientSize(browser, dir, pkg) {
  const page = await browser.newPage({serviceWorkers: 'block'})
  try {
    const paths = readdirSync(dir, {recursive: true, withFileTypes: true}).filter(f => f.isFile())
      .map(f => join(f.parentPath, f.name).slice(dir.length + 1)).sort()
    const assets = new Set(paths)
    const loaded = new Set(), errors = []
    let orders = false
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.hostname === 'fonts.googleapis.com') return route.abort()
      if (/\/api\/orders$/.test(url.pathname)) {
        orders = true
        return route.fulfill({json: {list: [], total: 0}, headers: {'Access-Control-Allow-Origin': '*'}})
      }
      const path = url.pathname === '/' ? (pkg.startsWith('svelte-') ? '200.html' : 'index.html')
        : decodeURIComponent(url.pathname.slice(1))
      if (url.hostname !== 'bundle.test' || !assets.has(path)) {
        if (['script', 'stylesheet', 'document'].includes(route.request().resourceType())) errors.push(url.href)
        return route.abort()
      }
      loaded.add(path)
      return route.fulfill({path: join(dir, path)})
    })
    await page.goto('https://bundle.test/', {waitUntil: 'networkidle'})
    if (!orders || errors.length) throw new Error(pkg + ' startup: ' + JSON.stringify({orders, errors}))
    const files = paths.filter(path => /\.(?:[cm]?js|css)$/.test(path)).map(path => {
      const bytes = readFileSync(join(dir, path))
      return {path, min: bytes.length, gzip: gzip(bytes), initial: loaded.has(path)}
    })
    const js = files.filter(f => !f.path.endsWith('.css'))
    const css = files.filter(f => f.path.endsWith('.css'))
    const sum = (group, field = 'gzip') => group.reduce((n, file) => n + file[field], 0)
    const initial = js.filter(f => f.initial)
    if (!initial.length) throw new Error('No startup JS in ' + pkg)
    return {pkg, jsMin: sum(js, 'min'), jsGzip: sum(js), initialGzip: sum(initial),
      cssGzip: sum(css), totalGzip: sum(js) + sum(css), files}
  } finally {
    await page.close()
  }
}
