import assert from 'node:assert/strict'
import {getHeapStatistics} from 'node:v8'
import {PerformanceObserver, constants} from 'node:perf_hooks'
import {setImmediate as tick} from 'node:timers/promises'
import {OrderRecord, UserRecord} from '@clean-architecture-playground/domain'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {Order} from '../../../../packages/core/src/order/order.js'
import {OrderPresentation} from '../../../../packages/core/src/order/order-presentation.js'
import {makeOrderFacade} from '../../../../packages/core/src/order/order-facade.js'
import {OrderList} from '../../../../packages/core/src/order-list/order-list.js'
import {OrderListPresentation} from '../../../../packages/core/src/order-list/order-list-presentation.js'
import {makeOrderListFacade} from '../../../../packages/core/src/order-list/order-list-facade.js'
import {makeOrderController} from '../../../../packages/native-example/src/order/controller.js'
import {presentOrder} from '../../../../packages/native-example/src/order/presenter.js'
import {presentOrderList} from '../../../../packages/native-example/src/order-list/presenter.js'
import {makeTask} from '../paths.mjs'

const task = JSON.parse(process.argv[2])
const {kind, path, size, counts, operations} = task
const record = OrderRecordStub.make({sum: 123.45})
const user = UserRecordStub.make()
const page = {total: size, list: Array.from({length: size ?? 0}, (_, i) => ({...record, id: String(i)}))}
const dependencies = {
  orderStore: {getOrder: async () => record, listOrders: async () => page},
  userStore: {getUser: async () => user, getUsers: async () => [user]},
  orderEvents: {on: () => () => {}},
}
const identity = x => x
const project = path.endsWith('UI') ? (size ? presentOrderList : presentOrder) : identity
const change = {name: 'shippingAddress', value: 'New address'}

async function form(direct = path.startsWith('direct')) {
  if (path === 'entity' || direct) {
    const loaded = Order.setLoaded(Order.make(), {
      orderRecord: OrderRecord.make(record), userRecord: UserRecord.make(user),
    })
    const state = Order.updateField(loaded, change)
    if (path === 'entity') return state
    return {state, output: project(OrderPresentation.fromOrder(state))}
  }
  const facade = makeOrderFacade(dependencies)
  if (path === 'emptyFacade') return facade
  await facade.render(record.id)
  if (path === 'loadedFacade') return facade
  const controller = makeOrderController(facade, record.id)
  const instance = {facade, controller}
  facade.presentation.subscribe(value => { instance.output = project(value) })
  controller.change({target: change})
  return instance
}

async function list(direct = path === 'direct') {
  if (direct) {
    const state = OrderList.refresh(OrderList.make({limit: size}), {page, users: [user]})
    return {state, output: project(OrderListPresentation.fromOrderList(state))}
  }
  const facade = makeOrderListFacade(dependencies)
  await facade.render({pageSize: size})
  const instance = {facade, output: project(facade.presentation.get())}
  facade.presentation.subscribe(value => { instance.output = project(value) })
  return instance
}

function check(instance) {
  if (size) {
    const output = instance.output
    assert.equal(output.orders.length, size)
    assert.equal(output.orders[size - 1].userName, user.name)
    if (path === 'controllerUI') assert.equal(output.list.length, size)
  } else if (path === 'entity') assert.equal(instance.data.shippingAddress, change.value)
  else if (path === 'emptyFacade') assert.equal(instance.presentation.get().status, undefined)
  else if (path === 'loadedFacade') assert.equal(instance.presentation.get().status, 'editing')
  else assert.equal((instance.output.data ?? instance.output.order).shippingAddress, change.value)
}

async function collect() {
  // Allow weak references and completed promise chains to clear across turns.
  for (let i = 0; i < 3; i++) {
    await tick()
    global.gc()
  }
  return process.memoryUsage().heapUsed
}

async function retained() {
  const create = size ? list : form
  if (path.startsWith('controller'))
    assert.deepEqual((await create()).output, (await create(true)).output)
  const slots = new Array(counts.at(-1)).fill(null)
  const warmup = Math.min(250, counts.at(-1))
  for (let i = 0; i < warmup; i++) slots[i] = await create()
  check(slots[0])
  slots.fill(null)
  await collect()
  const baseline = await collect()
  const samples = []
  let n = 0
  for (const count of counts) {
    while (n < count) slots[n++] = await create()
    const heap = await collect()
    samples.push({count, heap, bytesEach: (heap - baseline) / count})
  }
  for (const instance of slots) check(instance)
  return {baseline, samples}
}

async function pressure() {
  let last
  let deliveries = 0
  const factory = kind === 'store' ? (await import('../stores/tasks.mjs')).makeTask : makeTask
  const step = await factory(path, output => { last = output; deliveries++ })
  const run = n => {
    for (let i = 0; i < n; i++) step()
  }
  run(task.warmup ?? 20000)
  const events = []
  const observer = new PerformanceObserver(entries => events.push(...entries.getEntries()))
  observer.observe({entryTypes: ['gc']})
  await collect()
  deliveries = 0
  const before = getHeapStatistics().total_allocated_bytes
  assert.ok(Number.isFinite(before), 'Requires V8 total_allocated_bytes')
  const start = performance.now()
  run(operations)
  const end = performance.now()
  const allocated = getHeapStatistics().total_allocated_bytes - before
  await tick()
  await tick()
  observer.disconnect()
  assert.equal(deliveries, task.workload === 'typing' ? operations * 50 : operations)
  if (kind === 'edit') assert.equal((last.data ?? last.order).shippingAddress, record.shippingAddress)
  else if (task.workload === 'typing') assert.equal(last.order.shippingAddress.length, 50)
  else if (task.workload === 'edit') assert.equal(last.closeNeedsConfirmation, false)
  else assert.equal(last.orders[Number(task.workload) / 2].paymentStatus, 'unpaid')
  const gc = events.filter(entry => entry.startTime >= start && entry.startTime < end)
  const count = kind => gc.filter(entry => entry.detail.kind === kind).length
  return {allocated, bytesEach: allocated / operations, elapsedMs: end - start,
    minor: count(constants.NODE_PERFORMANCE_GC_MINOR), major: count(constants.NODE_PERFORMANCE_GC_MAJOR),
    gcMs: gc.reduce((sum, entry) => sum + entry.duration, 0)}
}

console.log(JSON.stringify({...task, ...await (counts ? retained() : pressure())}))
