import assert from 'node:assert/strict'
import {setImmediate as tick} from 'node:timers/promises'
import {prepare} from './active.mjs'
import {record} from '../stores/tasks.mjs'

const task = JSON.parse(process.argv[2])
const {store, size, counts} = task
const create = await prepare(store, size)
const input = size
  ? {...record, id: String(size / 2), paymentStatus: 'paid'}
  : {target: {name: 'shippingAddress', value: 'New address'}}
const restore = size
  ? {...input, paymentStatus: 'unpaid'}
  : {target: {name: 'shippingAddress', value: record.shippingAddress}}

async function open() {
  const slot = {handle: undefined, output: undefined, calls: 0}
  slot.handle = await create(value => {
    slot.output = value
    slot.calls++
  })
  slot.handle.update(input)
  return slot
}

function verifyActive(slot) {
  assert.equal(slot.calls, 1)
  if (size) {
    assert.equal(slot.output.orders.length, size)
    assert.equal(slot.output.orders[size / 2].paymentStatus, 'paid')
  } else {
    assert.equal(slot.output.order.shippingAddress, input.target.value)
    assert.equal(slot.output.canSave, true)
  }
}

async function collect() {
  for (let i = 0; i < 3; i++) {
    await tick()
    global.gc()
  }
  return process.memoryUsage().heapUsed
}

const population = new Array(counts.at(-1)).fill(null)
const warm = []
for (let i = 0; i < Math.min(100, population.length); i++) warm.push(await open())
verifyActive(warm[0])
const plain = await prepare('plain', size)
let expected
const reference = await plain(value => { expected = value })
reference.update(input)
assert.deepEqual(warm[0].output, expected)
await collect()
const baseline = await collect()
const samples = []
let n = 0
for (const count of counts) {
  while (n < count) population[n++] = await open()
  const heap = await collect()
  samples.push({count, heap, bytesEach: (heap - baseline) / count})
}

// Verify every root and subscriber after the last heap reading. A shared
// singleton or stale snapshot would fail the restore or delivery checks.
reference.update(restore)
for (const slot of population) {
  verifyActive(slot)
  slot.handle.update(restore)
  assert.equal(slot.calls, 2)
  if (size) assert.equal(slot.output.orders[size / 2].paymentStatus, 'unpaid')
  else assert.equal(slot.output.closeNeedsConfirmation, false)
}
assert.deepEqual(population[0].output, expected)
assert.deepEqual(population.at(-1).output, expected)
verifyActive(await open())
for (const slot of population) assert.equal(slot.calls, 2)
for (const slot of warm) verifyActive(slot)
console.log(JSON.stringify({...task, baseline, samples, verified: n, warm: warm.length}))
