import {assert} from 'chai'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {InputError} from '../../errors/input-error.js'
import {setupOrderList} from '../test-fixtures.js'
import {OrderRecordStub, OrderPageStub} from '../../dependencies/data-store/test-fixtures.js'
import {OrderListPresentationStub} from '../test-fixtures.js'

suite('Render order list', () => {
  test('present empty order list before rendering', () => {
    const {presentation} = setupOrderList()

    assert.deepEqual(presentation.get(), {loading: false, list: [], error: undefined, offset: 0, limit: 5, total: 0})
  })

  test('load first page of 5 orders by default', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()

    await orderList.render()

    assert.deepEqual(dataStore.get.theOnlyCall.slice(0, 2), ['orders', {offset: 0, limit: 5}])
    assert.equal(presentation.get().limit, 5)
  })

  ;[1, 10].forEach((limit) => {
    test(`load first page of requested order count: ${limit}`, async () => {
      const {orderList, presentation, dataStore} = setupOrderList()

      await orderList.render({limit})

      assert.deepEqual(dataStore.get.theOnlyCall.slice(0, 2), ['orders', {offset: 0, limit}])
      assert.equal(presentation.get().limit, limit)
    })
  })

  test('present loaded first page', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()
    dataStore.get.for('orders', {offset: 0, limit: 5})
      .returns(OrderPageStub.make({list: [OrderRecordStub.make({id: '1'}), OrderRecordStub.make({id: '2'})], total: 2}))

    await orderList.render()

    assert.deepEqual(presentation.get().list.map(({id}) => id), ['1', '2'])
  })

  test('replace previously rendered orders, when rendered again', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()
    dataStore.get.for('orders', {offset: 0, limit: 5})
      .returns(OrderPageStub.make({list: [OrderRecordStub.make({id: 'previous'})], total: 1}))
    dataStore.get.for('orders', {offset: 0, limit: 3})
      .returns(OrderPageStub.make({list: [OrderRecordStub.make({id: 'current'})], total: 1}))
    await orderList.render({limit: 5})

    await orderList.render({limit: 3})

    assert.deepEqual(presentation.get().list.map(({id}) => id), ['current'])
  })

  ;[0, -1, 1.5, '5', null].forEach((limit) => {
    test(`reject invalid limit: ${JSON.stringify(limit)}`, async () => {
      const {orderList, dataStore} = setupOrderList()

      await assertCoreErrorAsync(() => orderList.render({limit}), {
        type: InputError,
        message: 'Limit must be a positive integer',
        code: 'invalid-limit',
      })
      assert.isFalse(dataStore.get.called)
    })
  })

  test('present only rendered orders, when rendered during loading more', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({list: OrderListPresentationStub.makeOrders(5)}),
    })
    dataStore.get.defer()

    const loadingMore = orderList.update()
    const rendering = orderList.render({limit: 10})
    const renderedPage = dataStore.get.resolve(1, OrderPageStub.make({list: [OrderRecordStub.make({id: 'rendered'})]}))
    const renderedPageUsers = dataStore.get.resolve(2, [])
    const stalePage = dataStore.get.resolve(0, OrderPageStub.make({list: [OrderRecordStub.make({id: 'stale'})]}))

    await renderedPage
    await renderedPageUsers
    await rendering
    await stalePage
    await loadingMore

    assert.deepEqual(presentation.get().list.map(({id}) => id), ['rendered'])
  })
})
