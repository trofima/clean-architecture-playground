import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {InputError} from '../../errors/input-error.js'
import {setupOrderList, setupRenderedOrderList} from '../test-fixtures.js'
import {OrderPageStub} from '../../dependencies/order-store/test-fixtures.js'

suite('Render order list', () => {
  test('present empty order list before rendering', () => {
    const {presentation} = setupOrderList()

    assert.deepEqual(presentation.get(), {
      orders: [],
      total: 0,
      page: 0,
      pageSize: 5,
      totalPages: 0,
      loading: undefined,
      hasMore: false,
      canLoadMore: false,
      error: undefined,
    })
  })

  ;[
    {description: 'for the first time', setup: () => setupOrderList()},
    {description: 'again', setup: () => setupRenderedOrderList({orders: OrderRecordStub.makeMany(1)})},
  ].forEach(({description, setup}) => {
    test(`present loading of list showing no orders, when rendered ${description}`, async () => {
      const {orderList, presentation, orderStore} = await setup()
      orderStore.listOrders.defer()

      const rendering = orderList.render()

      assert.deepInclude(presentation.get(), {orders: [], loading: 'list'})
      await orderStore.listOrders.resolve(0, OrderPageStub.make())
      await rendering
    })
  })

  test('load first page of 5 orders by default', async () => {
    const {orderList, presentation, orderStore} = setupOrderList()

    await orderList.render()

    assert.deepEqual(orderStore.listOrders.theOnlyCall[0], {offset: 0, limit: 5})
    assert.equal(presentation.get().pageSize, 5)
  })

  ;[1, 10].forEach((pageSize) => {
    test(`load first page of requested size: ${pageSize}`, async () => {
      const {orderList, presentation, orderStore} = setupOrderList()

      await orderList.render({pageSize})

      assert.deepEqual(orderStore.listOrders.theOnlyCall[0], {offset: 0, limit: pageSize})
      assert.equal(presentation.get().pageSize, pageSize)
    })
  })

  test('present loaded first page', async () => {
    const {orderList, presentation, orderStore} = setupOrderList()
    orderStore.listOrders.for({offset: 0, limit: 5})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeWithIds('1', '2'), total: 2}))

    await orderList.render()

    assert.deepEqual(presentation.get().orders.map(({id}) => id), ['1', '2'])
  })

  test('replace previously rendered orders, when rendered again', async () => {
    const {orderList, presentation, orderStore} = setupOrderList()
    orderStore.listOrders.for({offset: 0, limit: 5})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeWithIds('previous'), total: 1}))
    orderStore.listOrders.for({offset: 0, limit: 3})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeWithIds('current'), total: 1}))
    await orderList.render({pageSize: 5})

    await orderList.render({pageSize: 3})

    assert.deepEqual(presentation.get().orders.map(({id}) => id), ['current'])
  })

  ;[0, -1, 1.5, '5', null].forEach((pageSize) => {
    test(`reject invalid page size: ${JSON.stringify(pageSize)}`, async () => {
      const {orderList, orderStore} = setupOrderList()

      await assertCoreErrorAsync(() => orderList.render({pageSize}), {
        type: InputError,
        message: 'Page size must be a positive integer',
        code: 'invalid-page-size',
      })
      assert.isFalse(orderStore.listOrders.called)
    })
  })

  test('present only rendered orders, when rendered during loading more', async () => {
    const {orderList, presentation, orderStore, userStore} = await setupRenderedOrderList({
      orders: OrderRecordStub.makeMany(5),
      total: 10,
    })
    orderStore.listOrders.defer()
    userStore.getUsers.defer()

    const loadingMore = orderList.update()
    const rendering = orderList.render({pageSize: 10})
    const renderedPage = orderStore.listOrders.resolve(1, OrderPageStub.make({list: OrderRecordStub.makeWithIds('rendered')}))
    const renderedPageUsers = userStore.getUsers.resolve(0, [])
    const stalePage = orderStore.listOrders.resolve(0, OrderPageStub.make({list: OrderRecordStub.makeWithIds('stale')}))

    await renderedPage
    await renderedPageUsers
    await rendering
    await stalePage
    await loadingMore

    assert.deepEqual(presentation.get().orders.map(({id}) => id), ['rendered'])
  })
})
