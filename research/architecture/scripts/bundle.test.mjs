import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {gzip} from './bundle-client.mjs'
import {platforms, results} from './production.mjs'

const {libraries, core, pairs} = JSON.parse(readFileSync(join(results, 'bench-bundle.json'), 'utf8'))

test('individual gzip streams use level 9 and library entries have versions', () => {
  const sample = Buffer.from('orders/'.repeat(20000))
  assert.equal(gzip(sample), gzipSync(sample, {level: 9}).length)
  for (const l of libraries) {
    assert.ok(l.version && l.symbols.length && !l.symbols.includes('*'))
    assert.ok(l.raw > 0 && l.min > 0 && l.gzip > 0)
  }
  assert.ok(core.full.min > core.own.min)
})

test('all client totals and comparisons reconcile to emitted files', () => {
  assert.deepEqual(pairs.map(p => p.platform), platforms)
  for (const {ca, bp, delta, deltaPercent, estimatedCorePercent} of pairs) {
    for (const app of [ca, bp]) {
      const {files} = app
      assert.equal(new Set(files.map(f => f.path)).size, files.length)
      assert.ok(files.every(f => /\.(?:[cm]?js|css)$/.test(f.path)))
      const js = files.filter(f => !f.path.endsWith('.css'))
      const sum = (items, key) => items.reduce((total, f) => total + f[key], 0)
      assert.equal(app.jsMin, sum(js, 'min'))
      assert.equal(app.jsGzip, sum(js, 'gzip'))
      assert.equal(app.initialGzip, sum(js.filter(f => f.initial), 'gzip'))
      assert.ok(app.initialGzip > 0 && app.initialGzip <= app.jsGzip)
      assert.equal(app.totalGzip, sum(files, 'gzip'))
      assert.equal(app.totalGzip, app.jsGzip + app.cssGzip)
    }
    assert.equal(delta, ca.jsGzip - bp.jsGzip)
    assert.equal(deltaPercent, 100 * delta / bp.jsGzip)
    assert.equal(estimatedCorePercent, 100 * core.full.gzip / ca.jsGzip)
  }
})
