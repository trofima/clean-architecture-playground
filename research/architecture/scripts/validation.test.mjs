import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {rmSync} from 'node:fs'
import {join, relative} from 'node:path'
import {buildSync} from 'esbuild'
import {root, workspace} from './validation-workspace.mjs'

const order = {
  id: '1', user: 'u', sum: 0, shippingAddress: 'Main St', paymentStatus: 'paid',
  fulfillmentStatus: 'pending', createdDate: '2024-02-29T04:05:06.000Z', updatedDate: '2024-02-29T04:05:06.000Z',
}
const inputs = [order, {...order, extra: true}, null, [], {}, 'bad']
for (const key of Object.keys(order)) {
  for (const value of [null, undefined, 0, false, [], {}, '']) inputs.push({...order, [key]: value})
}
for (const sum of [-1, 0.1, Infinity, NaN, '10']) inputs.push({...order, sum})
for (const createdDate of ['2023-02-29T01:00:00Z', '2020-01-01T04:05:06+02:00', '2020-01-01 04:05:06-0500',
  '2020-01-01T04:05Z', '2020-01-01T25:00:00Z', '2020-01-01T04:05:06.123456789Z']) inputs.push({...order, createdDate})
inputs.push({...order, shippingAddress: '  '}, {...order, paymentStatus: 'unknown'})

const entries = {
  domain: 'domain/src/order-record/order-record.js',
  native: 'native-example-bp/src/api/schemas.ts',
  react: 'react-example-bp/src/orders/data-access/order-schemas.ts',
  vue: 'vue-example-bp/src/orders/data-access/order-schemas.ts',
  angular: 'angular-example-bp/src/app/orders/data-access/order-schemas.ts',
  svelte: 'svelte-example-bp/src/lib/api/schemas.ts',
  'react-native': 'react-native-example-bp/src/orders/data-access/order-schemas.ts',
}

async function probe(dir, name, file, migrated) {
  const validator = migrated ? 'valibot' : name === 'svelte' ? 'zod' : 'zod/mini'
  const code = name === 'domain' ? 'export const parse = app.OrderRecord.make'
    : name === 'native' ? 'export const parse = app.parseOrderRecord'
      : `import {parse as validate} from '${validator}'
         export const parse = value => validate(app.${name === 'svelte' ? 'orderRecordSchema' : 'orderDtoSchema'}, value)`
  const {outputFiles} = buildSync({
    stdin: {resolveDir: dir, contents: "import * as app from './packages/" + file + "'\n" + code},
    tsconfigRaw: {}, platform: 'node', bundle: true, write: false, format: 'esm',
  })
  const {parse} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  return inputs.map(value => {
    try { return parse(value) } catch (error) {
      if (!['invalid-record', 'ZodError', '$ZodError', 'ValiError'].includes(error.code ?? error.name)) throw error
      return null
    }
  })
}

test('replacing validation preserves acceptance and parsed records for ' + inputs.length + ' inputs per implementation', async () => {
  const dir = workspace()
  try {
    const patches = ['custom', 'valibot'].map(name => join(import.meta.dirname, '../experiments/validation', name + '.patch'))
    execFileSync('git', ['apply', '--directory=' + relative(root, dir), ...patches], {cwd: root})
    for (const [name, file] of Object.entries(entries)) {
      const expected = await probe(root, name, file, false)
      assert.deepEqual(expected[1], order)
      assert.equal(expected[2], null)
      const actual = await probe(dir, name, file, true)
      for (const [i, input] of inputs.entries()) {
        assert.deepEqual(actual[i], expected[i], name + ' input ' + i + ': ' + JSON.stringify(input))
      }
    }
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
