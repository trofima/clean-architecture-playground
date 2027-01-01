import assert from 'node:assert/strict'
import {makeTask, paths, workloads, stores, record, user} from './tasks.mjs'

for (const work of workloads) {
  let expected
  for (const store of stores) {
    const name = store + '-' + work
    const outputs = []
    const step = await makeTask(name, value => outputs.push(value))
    assert.equal(outputs.length, 0)
    const calls = work === 'typing' ? 2 : work === 'edit' ? 16 : 4
    for (let i = 0; i < calls; i++) {
      step()
      assert.equal(outputs.length, (i + 1) * (work === 'typing' ? 50 : 1), name)
    }
    if (work === 'edit') {
      assert.deepEqual(outputs.slice(0, 8).map(x => x.canSave), [true, false, false, false, true, true, true, false])
      assert.deepEqual(outputs.slice(0, 4).map(x => x.closeNeedsConfirmation), [true, true, true, false])
      assert.equal(outputs[1].fieldErrors.shippingAddress.code, 'required')
      assert.equal(outputs[2].fieldErrors.shippingAddress.code, 'required')
    } else if (work === 'typing') {
      outputs.forEach((value, i) => assert.equal(value.order.shippingAddress.length, i % 50 + 1))
    } else {
      const index = Number(work) / 2
      assert.equal(outputs[0].orders.length, Number(work))
      assert.deepEqual(outputs.map(x => x.orders[index].paymentStatus), ['paid', 'unpaid', 'paid', 'unpaid'])
      assert.strictEqual(outputs[0].orders[0], outputs[1].orders[0])
    }
    if (expected) assert.deepEqual(outputs, expected, name)
    else expected = outputs
  }
}
for (const store of stores) {
  const {list} = await import('./' + store + '.mjs')
  const records = [{...record}, {...record, id: 'other'}, {...record, sum: 42}]
  const outputs = []
  const save = await list({records, user}, value => outputs.push(value.orders))
  const paid = {...record, paymentStatus: 'paid'}
  save(paid)
  save({...paid, fulfillmentStatus: 'fulfilled'})
  assert.equal(outputs.length, 2, store)
  assert.deepEqual(outputs[0].map(row => row.paymentStatus), ['paid', 'unpaid', 'paid'], store)
  assert.deepEqual(outputs[0].map(row => row.fulfillmentStatus), ['pending', 'pending', 'pending'], store)
  assert.deepEqual(outputs[1].map(row => row.fulfillmentStatus), ['fulfilled', 'pending', 'fulfilled'], store)
  assert.strictEqual(outputs[0][1], outputs[1][1], store)
  assert.equal(outputs[1][2].sum, 42, store)
}
console.log('Verified ' + paths.length + ' store workloads and duplicate IDs across all ' + stores.length + ' implementations.')
