import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

const address = 'Ukraine, Kyiv, Khreshchatyk St, 1'
const orders = Array.from({length: 1000}, (_, i) => ({
  id: String(i + 1), user: String(i + 1), sum: 10 * (i + 1), shippingAddress: address,
  paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
  createdDate: '2023-11-12T08:12:00.000Z', updatedDate: '2023-11-13T09:30:00.000Z',
}))
const users = orders.map(({id}) => ({id, name: 'Customer ' + id.padStart(4, '0'), billingAddress: 'Kyiv, Ukraine'}))

export function fixture({pathname, searchParams}) {
  if (pathname === '/api/orders') {
    const offset = Number(searchParams.get('offset'))
    const limit = Number(searchParams.get('limit') ?? 10)
    return {list: orders.slice(offset, offset + limit), total: orders.length}
  }
  if (pathname === '/api/users') return searchParams.get('ids').split(',').map(id => users[id - 1])
  const match = pathname.match(/^\/api\/(orders|users)\/(\d+)$/)
  if (match) return (match[1] === 'orders' ? orders : users)[match[2] - 1]
}

export function client(dir, platform) {
  const files = new Map(readdirSync(dir, {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => {
    const path = join(f.parentPath, f.name)
    return [path.slice(dir.length + 1), readFileSync(path)]
  }))
  return {files, index: platform === 'svelte' ? '200.html' : 'index.html',
    size: ['native', 'svelte'].includes(platform) ? 5 : 10}
}

// Runs in the document, so wall times exclude Playwright's polling and IPC delays.
function instrument({size, address}) {
  const events = []
  const observer = new PerformanceObserver(list => events.push(...list.getEntries()))
  observer.observe({type: 'event', durationThreshold: 16, buffered: true})
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const root = () => document.querySelector('app-root')?.shadowRoot
  const list = () => root()?.querySelector('app-order-list,order-list-page')?.shadowRoot ?? document.body
  const field = () => root()?.querySelector('app-order,order-page')?.shadowRoot
    ?.querySelector('wa-input[name="shippingAddress"]')?.shadowRoot?.querySelector('input')
    ?? document.querySelector('#shipping-address,mat-form-field input:enabled:not([readonly])')
  async function ready(predicate, start) {
    while (!predicate()) {
      if (performance.now() - start > 15000) throw Error('Timed out waiting for content: ' + list()?.textContent.slice(-350))
      await frame()
    }
    await frame()
    return performance.now() - start
  }
  function rows(n, start) {
    return ready(() => list()?.textContent.includes('Customer ' + String(n).padStart(4, '0')), start)
  }
  let click
  addEventListener('click', event => { click = event.timeStamp }, true)
  window.bench = {
    startup: rows(size, 0),
    next(n) {
      const top = document.documentElement.scrollHeight
      const start = performance.now()
      scrollTo({top, behavior: 'instant'})
      return rows(n, start)
    },
    open: () => ready(() => {
      const input = field()
      return input?.value === address && !input.disabled && !input.readOnly && input.getClientRects().length
    }, click),
    async finish() {
      await frame()
      await frame()
      events.push(...observer.takeRecords())
      const groups = new Map()
      for (const e of events) {
        if (!e.interactionId) continue
        const group = groups.get(e.interactionId) ?? {key: false, duration: 0}
        group.duration = Math.max(group.duration, e.duration)
        group.key ||= e.name.startsWith('key') || e.name === 'input' || e.name === 'beforeinput'
        groups.set(e.interactionId, group)
      }
      const all = [...groups.values()]
      const keys = all.filter(e => e.key)
      const clicks = all.filter(e => !e.key)
      const max = entries => entries.length ? Math.max(...entries.map(e => e.duration)) : null
      return {labInp: max(all), clickLatency: max(clicks), typingLatency: max(keys), observedKeys: keys.length,
        value: field().value}
    },
  }
}

export async function measure(browser, {files, index, size}, rate, maxRows, typingProbe) {
  const page = await browser.newPage({serviceWorkers: 'block', viewport: {width: 1280, height: 300}})
  const errors = [], offsets = []
  try {
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => {
      const req = route.request()
      const url = new URL(req.url())
      if (url.pathname.startsWith('/api/')) {
        const json = fixture(url)
        if (json && req.method() === 'GET') {
          if (json.list) offsets.push(Number(url.searchParams.get('offset')))
          return route.fulfill({json, headers: {'Access-Control-Allow-Origin': '*'}})
        }
      }
      const path = url.pathname === '/' ? index : decodeURIComponent(url.pathname.slice(1))
      if (url.hostname === 'browser.test' && files.has(path))
        return route.fulfill({body: files.get(path),
          contentType: {js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml',
            json: 'application/json', woff2: 'font/woff2'}[path.split('.').at(-1)] ?? 'application/octet-stream'})
      if (url.pathname.startsWith('/api/') || (url.hostname === 'browser.test' && ['document', 'stylesheet', 'script'].includes(req.resourceType())))
        errors.push(url.href)
      return route.abort()
    })
    await page.addInitScript(instrument, {size, address})
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', {rate})
    await cdp.send('Performance.enable')
    const script = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'ScriptDuration').value * 1000
    const baseline = await script()
    await page.goto('https://browser.test/', {waitUntil: 'commit'})
    const timeToList = await page.evaluate(() => window.bench.startup)
    const startupScript = await script() - baseline
    const fcp = await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      undefined, {timeout: 5000})
    const result = {timeToList, startupScript, fcp: await fcp.jsonValue()}
    assert.ok(result.fcp > 0 && result.startupScript > 0)
    for (let n = size; n <= maxRows; n += size) {
      const sample = [10, 50, 100, 500].includes(n)
      const before = sample && await script()
      const elapsed = await page.evaluate(count => window.bench.next(count), n + size)
      if (sample) {
        result['pagination' + n] = elapsed
        result['paginationScript' + n] = await script() - before
      }
    }
    assert.deepEqual(offsets, Array.from({length: maxRows / size + 1}, (_, i) => i * size))
    const labels = await page.evaluate(() => {
      const root = document.querySelector('app-root')?.shadowRoot
      const list = root?.querySelector('app-order-list,order-list-page')?.shadowRoot ?? document.body
      return list.textContent.match(/Customer \d{4}/g)
    })
    assert.deepEqual(labels, users.slice(0, maxRows + size).map(user => user.name))
    await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}))
    const row = page.getByText(users[0].name, {exact: true}).first()
    await row.click({trial: true, timeout: 5000})
    const beforeOpen = await script()
    await row.click({timeout: 5000})
    result.openOrder = await page.evaluate(() => window.bench.open())
    result.openScript = await script() - beforeOpen
    const field = page.locator('wa-input[name="shippingAddress"] input, #shipping-address, mat-form-field input:enabled:not([readonly])').first()
    await field.focus({timeout: 5000})
    await page.waitForTimeout(350)
    if (typingProbe) await typingProbe.start(page)
    const beforeTyping = await script()
    await page.keyboard.type('abcdefghij', {delay: 80})
    const {value, ...latency} = await page.evaluate(() => window.bench.finish())
    result.typingScript = await script() - beforeTyping
    if (typingProbe) result.profile = await typingProbe.finish(page)
    assert.ok(value.includes('abcdefghij'))
    assert.equal(value.replace('abcdefghij', ''), address)
    assert.ok(Number.isFinite(result.openOrder))
    assert.deepEqual(errors, [])
    return {...result, ...latency}
  } catch (e) {
    throw Error(JSON.stringify({errors, offsets}) + ' ' + e.message, {cause: e})
  } finally {
    await page.context().close()
  }
}
