import {assert} from 'chai'
import {join} from 'node:path'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {JsonOrderStore} from './json-order-store.js'
import {makeTemporaryDirectory, writeJson} from './test-fixtures.js'

suite('json order store', () => {
  const orders = OrderRecordStub.makeWithIds('1', '2', '3')
  let directory, store
  setup(async () => {
    directory = await makeTemporaryDirectory()
    const path = join(directory.path, 'orders.json')
    await writeJson(path, orders)
    store = new JsonOrderStore(path)
  })
  teardown(() => directory.remove())

  test('list a page of orders with their total', async () => {
    assert.deepEqual(await store.listOrders({offset: 1, limit: 1}), {list: [orders[1]], total: 3})
    assert.deepEqual(await store.listOrders({offset: 2, limit: 5}), {list: [orders[2]], total: 3})
    assert.deepEqual(await store.listOrders({offset: 5, limit: 5}), {list: [], total: 3})
  })

  test('find an order', async () => {
    assert.deepEqual(await store.findOrder('2'), orders[1])
    assert.isUndefined(await store.findOrder('4'))
  })

  test('save an order in place', async () => {
    const order = {...orders[1], paymentStatus: 'paid'}
    await store.saveOrder(order)
    assert.deepEqual((await store.listOrders({offset: 0, limit: 3})).list, [orders[0], order, orders[2]])
  })

  test('remove an order, telling whether there was one', async () => {
    assert.isTrue(await store.removeOrder('2'))
    assert.isFalse(await store.removeOrder('2'))
    assert.deepEqual(await store.listOrders({offset: 0, limit: 3}), {list: [orders[0], orders[2]], total: 2})
  })
})
