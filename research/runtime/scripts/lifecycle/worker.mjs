import assert from 'node:assert/strict'
import {setImmediate as tick} from 'node:timers/promises'
import {EventEmitter} from '@borshch/utilities'
import {makeOrderFacade} from '../../../../packages/core/src/order/order-facade.js'
import {makeOrderListFacade} from '../../../../packages/core/src/order-list/order-list-facade.js'
import {presentOrderList} from '../../../../packages/angular-example/src/app/order-list/presenter.js'
import {record, user} from '../stores/tasks.mjs'

const {scenario, batch, batches, stride, warmup} = JSON.parse(process.argv[2])
const bus = new EventEmitter()
const probes = []
const sampled = {}
let sampling = false
function watch(kind, target) {
  if (!sampling) return
  probes.push({kind, ref: new WeakRef(target)})
  sampled[kind] = (sampled[kind] ?? 0) + 1
}

async function collect() {
  // WeakRef targets stay alive through the job that created or dereferenced them.
  for (let i = 0; i < 3; i++) {
    await tick()
    global.gc()
  }
}

async function control() {
  let listener = () => {}
  const ref = new WeakRef(listener)
  bus.on('control', listener)
  listener = null
  await collect()
  assert.ok(ref.deref())
  bus.off('control', ref.deref())
  await collect()
  assert.equal(ref.deref(), undefined)
}

let active = 0
let saves = 0
let closes = 0
const page = {list: [record], total: 1}
const dependencies = {
  orderStore: {getOrder: async () => record, listOrders: async () => page},
  userStore: {getUser: async () => user, getUsers: async () => [user]},
  navigator: {close: () => { closes++ }},
  orderEvents: {
    on(name, fn) {
      watch('listener', fn)
      const off = bus.on(name, fn)
      active++
      return () => { off(); active-- }
    },
    emit: (name, value) => bus.emit(name, value),
  },
}
bus.on('orderSaved', saved => {
  assert.equal(saved.shippingAddress, 'Edited')
  saves++
})

function subscribe(facade) {
  let deliveries = 0
  let stopped = false
  const consumer = () => {
    assert.ok(!stopped)
    deliveries++
  }
  watch('facade', facade)
  watch('consumer', consumer)
  const unsubscribe = facade.presentation.subscribe(consumer)
  return () => {
    assert.ok(deliveries > 0)
    unsubscribe()
    stopped = true
    facade.dispose()
    assert.equal(active, 0)
  }
}

async function edit() {
  const facade = makeOrderFacade(dependencies)
  const stop = subscribe(facade)
  await facade.render(record.id)
  for (let i = 0; i < 10; i++) facade.changeField('shippingAddress', i % 2 ? 'Edited' : '')
  const view = facade.presentation.get()
  assert.ok(view.canSave)
  watch('order', view.order)
  stop()
}

async function pendingLoad() {
  const list = scenario === 'list-load'
  const gate = Promise.withResolvers()
  let signal
  const load = (_, options) => {
    signal = options.signal
    return gate.promise
  }
  const create = list ? makeOrderListFacade : makeOrderFacade
  const facade = create({...dependencies, orderStore: {getOrder: load, listOrders: load}})
  const stop = subscribe(facade)
  const pending = facade.render(list ? {pageSize: 1} : record.id)
  assert.equal(signal.aborted, false)
  watch('signal', signal)
  stop()
  assert.ok(signal.aborted)
  gate.resolve(list ? page : record)
  await pending
}

async function pendingSave() {
  const gate = Promise.withResolvers()
  let payload
  const saveOrder = value => {
    payload = value
    return gate.promise
  }
  const facade = makeOrderFacade({...dependencies, orderStore: {...dependencies.orderStore, saveOrder}})
  const stop = subscribe(facade)
  await facade.render(record.id)
  facade.changeField('shippingAddress', 'Edited')
  const before = saves
  const pending = facade.save()
  watch('payload', payload)
  stop()
  gate.resolve(payload)
  await pending
  assert.equal(saves, before + 1)
  assert.equal(closes, 0)
}

function probeRow(view) {
  const item = presentOrderList(view).list[0]
  assert.equal(presentOrderList(view).list[0], item)
  watch('row', view.orders[0])
  watch('item', item)
}

async function listCycle() {
  const facade = makeOrderListFacade(dependencies)
  const stop = subscribe(facade)
  await facade.render({pageSize: 1})
  probeRow(facade.presentation.get())
  stop()
}

async function refresh(facade) {
  const prior = facade.presentation.get()
  probeRow(prior)
  await facade.update({refresh: true})
  const current = facade.presentation.get()
  assert.equal(current.orders.length, 1)
  assert.notEqual(current.orders[0], prior.orders[0])
  assert.equal(active, 1)
}

const run = {edit, 'order-load': pendingLoad, 'list-load': pendingLoad, save: pendingSave, list: listCycle, refresh}[scenario]
await control()
let list, dispose
if (scenario === 'refresh') {
  list = makeOrderListFacade(dependencies)
  dispose = subscribe(list)
  await list.render({pageSize: 1})
}
for (let i = 0; i < warmup; i++) await run(list)
const heap = []
const survivors = []
for (let step = 0; step <= batches; step++) {
  if (step) {
    for (let i = 1; i <= batch; i++) {
      sampling = i % stride === 0
      await run(list)
    }
  }
  await collect()
  heap.push(process.memoryUsage().heapUsed)
  for (let i = probes.length - 1; i >= 0; i--) {
    if (!probes[i].ref.deref()) probes.splice(i, 1)
  }
  survivors.push(probes.length)
}
const remaining = {}
for (const {kind} of probes) remaining[kind] = (remaining[kind] ?? 0) + 1
dispose?.()
assert.equal(active, 0)
console.log(JSON.stringify({scenario, heap, sampled, survivors, remaining}))
