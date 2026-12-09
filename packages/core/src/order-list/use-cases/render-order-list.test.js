import {assert} from 'chai'
import {setupOrderList} from '../test-fixtures.js'
import {OrderPage} from '../../dependencies/data-store/order-page.js'
import {OrderRecord} from '../../dependencies/data-store/order-record.js'

suite('Render order list', () => {
  test('present empty order list before rendering', () => {
    const {presentation} = setupOrderList()

    assert.deepEqual(presentation.get(), {loading: false, list: [], error: undefined, offset: 0, limit: 0, total: 0})
  })

  test('load first page of 5 orders by default', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()

    await orderList.render()

    assert.deepEqual(dataStore.get.theOnlyCall, ['orders', {offset: 0, limit: 5}])
    assert.equal(presentation.get().limit, 5)
  })

  ;[1, 10].forEach((limit) => {
    test(`load first page of requested order count: ${limit}`, async () => {
      const {orderList, presentation, dataStore} = setupOrderList()

      await orderList.render({limit})

      assert.deepEqual(dataStore.get.theOnlyCall, ['orders', {offset: 0, limit}])
      assert.equal(presentation.get().limit, limit)
    })
  })

  test('present loaded first page', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()
    dataStore.get.for('orders', {offset: 0, limit: 5})
      .returns(OrderPage.make({list: [OrderRecord.make({id: '1'}), OrderRecord.make({id: '2'})], total: 2}))

    await orderList.render()

    assert.deepEqual(presentation.get().list.map(({id}) => id), ['1', '2'])
  })

  test('replace previously rendered orders, when rendered again', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()
    dataStore.get.for('orders', {offset: 0, limit: 5})
      .returns(OrderPage.make({list: [OrderRecord.make({id: 'previous'})], total: 1}))
    dataStore.get.for('orders', {offset: 0, limit: 3})
      .returns(OrderPage.make({list: [OrderRecord.make({id: 'current'})], total: 1}))
    await orderList.render({limit: 5})

    await orderList.render({limit: 3})

    assert.deepEqual(presentation.get().list.map(OrderRecord.getId), ['current'])
  })
})
