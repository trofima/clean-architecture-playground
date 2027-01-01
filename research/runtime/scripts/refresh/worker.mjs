import assert from 'node:assert/strict'
import {EventEmitter} from '@borshch/utilities'
import {Bench} from 'tinybench'
import {makeOrderListFacade} from '../../../../packages/core/src/order-list/order-list-facade.js'
import {presentOrderList} from '../../../../packages/angular-example/src/app/order-list/presenter.js'
import {record, user} from '../stores/tasks.mjs'

const [name, options] = process.argv.slice(2)
const {size, warmupTime, time} = JSON.parse(options)
const middle = size / 2
const records = Array.from({length: size}, (_, i) => ({...record, id: String(i)}))
const saved = ['unpaid', 'paid'].map(paymentStatus => ({...records[middle], paymentStatus}))
const orderEvents = new EventEmitter()
const facade = makeOrderListFacade({
  orderEvents,
  orderStore: {listOrders: async () => ({list: records, total: size})},
  userStore: {getUsers: async () => [user]},
})
await facade.render({pageSize: size})
let view = facade.presentation.get()
let result = presentOrderList(view)
let deliveries = 0
let index = 0
function present() {
  result = presentOrderList(view)
  deliveries++
}
const unsubscribe = facade.presentation.subscribe(next => {
  view = next
  present()
})
function advance() {
  index ^= 1
  records[middle] = saved[index]
}
function refresh() {
  advance()
  return facade.update({refresh: true})
}
function event() {
  advance()
  orderEvents.emit('orderSaved', records[middle])
}
// Allocate the same candidates for both presenter inputs outside the timer.
function prepare() {
  advance()
  const fresh = view.orders.map(row => ({...row}))
  fresh[middle].paymentStatus = saved[index].paymentStatus
  const orders = view.orders.slice()
  orders[middle] = fresh[middle]
  view = {...view, orders: name === 'cold' ? fresh : orders}
}
const run = {refresh, event, cold: present, warm: present}[name]
const beforeEach = run === present ? prepare : undefined
for (let i = 0; i < 4; i++) {
  const prior = result
  const before = deliveries
  beforeEach?.()
  await run()
  assert.equal(deliveries - before, name === 'refresh' ? 2 : 1)
  assert.equal(result.list.length, size)
  assert.equal(result.loading, false)
  assert.equal(result.list[middle].paymentStatus, i % 2 ? 'unpaid' : 'paid')
  assert.equal(result.list[middle].paymentTone, i % 2 ? 'pending' : 'success')
  for (let j = 0; j < size; j++) {
    const shared = (name === 'warm' || name === 'event') && j !== middle
    assert.equal(result.orders[j] === prior.orders[j], shared)
    assert.equal(result.list[j] === prior.list[j], shared)
    if (j !== middle) assert.deepEqual(result.list[j], prior.list[j])
  }
}
const bench = new Bench({warmupTime, time, throws: true, retainSamples: true})
bench.add(name, run, {async: run === refresh, beforeEach})
if (run === refresh) await bench.run()
else bench.runSync()
const {samples, samplesCount, mean, p50, p99} = bench.results[0].latency
const p95 = samples[Math.ceil(samplesCount * 0.95) - 1]
assert.ok(p50 <= p95 && p95 <= p99)
assert.equal(result.list[middle].paymentStatus, saved[index].paymentStatus)
unsubscribe()
facade.dispose()
console.log(JSON.stringify({name, samples: samplesCount, mean: mean * 1000, median: p50 * 1000, p95: p95 * 1000, p99: p99 * 1000}))
