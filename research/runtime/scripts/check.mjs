import assert from 'node:assert/strict'
import {makeTask, paths} from './paths.mjs'

const outputs = new Map()
for (const path of paths) {
  const values = []
  const step = await makeTask(path, value => values.push(value))
  for (let i = 0; i < 8; i++) {
    step()
    assert.equal(values.length, i + 1, path)
  }
  if (path === 'entity') assert.equal(values[0].data.shippingAddress, 'New address')
  else if (path.includes('-')) {
    const size = Number(path.split('-')[1])
    assert.equal(values[0].orders.length, size)
    assert.equal(values[0].orders[size / 2].paymentStatus, 'paid')
    assert.equal(values[1].orders[size / 2].paymentStatus, 'unpaid')
    if (path.startsWith('event')) assert.deepEqual(values, outputs.get('direct-' + size))
  } else if (path.endsWith('UI')) {
    assert.deepEqual(values.slice(0, 4).map(v => v.saveButton.disabled), [false, true, true, true])
    if (path !== 'directUI') assert.deepEqual(values, outputs.get('directUI'))
  } else {
    assert.deepEqual(values.slice(0, 4).map(v => v.closeNeedsConfirmation), [true, true, true, false])
    assert.deepEqual(values.slice(0, 4).map(v => v.canSave), [true, false, false, false])
    if (path !== 'direct') assert.deepEqual(values, outputs.get('direct'))
  }
  outputs.set(path, values)
}
console.log('Verified eight synchronous updates per path across ' + paths.length + ' paths.')
