import {assert} from 'chai'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../errors/input-error.js'
import {assertCoreError} from '../errors/test-fixtures.js'
import {OrderList} from './order-list.js'
import {OrderListStub} from './test-fixtures.js'
import {OrderPageStub} from '../dependencies/order-store/test-fixtures.js'

suite('order list', () => {
  suite('make', () => {
    test('make empty order list with default limit', () => {
      assert.deepEqual(OrderList.make(), {
        loading: undefined,
        error: undefined,
        list: [],
        offset: 0,
        limit: 5,
        total: 0,
      })
    })

    test('use requested limit', () => {
      assert.equal(OrderList.make({limit: 20}).limit, 20)
    })

    ;[0, -1, 1.5, '5', null].forEach((limit) => {
      test(`reject invalid limit: ${JSON.stringify(limit)}`, () => {
        assertCoreError(() => OrderList.make({limit}), {
          type: InputError,
          message: 'Page size must be a positive integer',
          code: 'invalid-page-size',
        })
      })
    })
  })

  suite('get next page query', () => {
    test('read page after loaded orders', () => {
      const orderList = OrderListStub.make({limit: 2, list: OrderListStub.makeOrders(4)})
      assert.deepEqual(OrderList.getNextPageQuery(orderList), {offset: 4, limit: 2})
    })

    test('read first page of empty list', () => {
      assert.deepEqual(OrderList.getNextPageQuery(OrderListStub.make()), {offset: 0, limit: 5})
    })

    test('read from offset, not from loaded order count', () => {
      const orderList = OrderListStub.make({limit: 2, offset: 4, list: OrderListStub.makeOrders(6)})
      assert.deepEqual(OrderList.getNextPageQuery(orderList), {offset: 4, limit: 2})
    })
  })

  suite('get refresh query', () => {
    test('read all loaded orders', () => {
      const orderList = OrderListStub.make({limit: 2, list: OrderListStub.makeOrders(4)})
      assert.deepEqual(OrderList.getRefreshQuery(orderList), {offset: 0, limit: 4})
    })

    test('read at least one page', () => {
      const orderList = OrderListStub.make({limit: 2, list: OrderListStub.makeOrders(1)})
      assert.deepEqual(OrderList.getRefreshQuery(orderList), {offset: 0, limit: 2})
    })

    test('read first page of empty list', () => {
      assert.deepEqual(OrderList.getRefreshQuery(OrderListStub.make()), {offset: 0, limit: 5})
    })
  })

  suite('start loading', () => {
    test('load more orders', () => {
      assert.equal(OrderList.startLoading(OrderListStub.make({list: OrderListStub.makeOrders(1), total: 2})).loading, 'more')
    })

    test('refresh shown orders', () => {
      const orderList = OrderListStub.make({list: OrderListStub.makeOrders(1)})
      assert.equal(OrderList.startLoading(orderList, {refresh: true}).loading, 'refresh')
    })

    test('load list anew, when refreshing a list showing no orders', () => {
      assert.equal(OrderList.startLoading(OrderListStub.make(), {refresh: true}).loading, 'list')
    })

    test('clear error', () => {
      const failed = OrderListStub.make({error: {message: 'Oj vej', code: 'code'}})
      assert.isUndefined(OrderList.startLoading(failed, {refresh: true}).error)
    })
  })

  suite('set error', () => {
    test('present error of empty list and stop loading', () => {
      const orderList = OrderList.setError(
        OrderListStub.make({loading: 'more'}),
        {message: 'Oj vej', code: 'code', stack: 'stack'},
      )
      assert.deepEqual(orderList.error, {message: 'Oj vej', code: 'code'})
      assert.isUndefined(orderList.loading)
    })

    test('do not present error over loaded orders', () => {
      const orderList = OrderList.setError(
        OrderListStub.make({loading: 'more', list: OrderListStub.makeOrders(1)}),
        {message: 'Oj vej', code: 'code'},
      )
      assert.isUndefined(orderList.error)
      assert.isUndefined(orderList.loading)
    })
  })

  suite('append page', () => {
    test('present page orders with their user names', () => {
      const order = OrderRecordStub.make({id: '1', user: 'userId'})
      const orderList = OrderList.appendPage(OrderListStub.make(), {
        page: OrderPageStub.make({list: [order]}),
        users: [UserRecordStub.make({id: 'anotherUserId', name: 'Another'}), UserRecordStub.make({id: 'userId', name: 'Name'})],
      })
      assert.deepEqual(orderList.list, [{
        id: '1',
        createdDate: order.createdDate,
        userName: 'Name',
        sum: order.sum,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        updating: false,
      }])
    })

    test('present no user name, when user is missing', () => {
      const orderList = OrderList.appendPage(OrderListStub.make(), {
        page: OrderPageStub.make({list: [OrderRecordStub.make({user: 'userId'})]}),
        users: [],
      })
      assert.isUndefined(orderList.list[0].userName)
    })

    test('append page orders and move offset', () => {
      const first = OrderListStub.makeOrder({id: '1'})
      const orderList = OrderList.appendPage(OrderListStub.make({list: [first], total: 5}), {
        page: OrderPageStub.make({list: OrderRecordStub.makeWithIds('2'), total: 6}),
        users: [],
      })
      assert.deepEqual(orderList.list.map(({id}) => id), ['1', '2'])
      assert.deepInclude(orderList, {offset: 2, total: 6})
    })

    test('stop loading', () => {
      const orderList = OrderList.appendPage(OrderListStub.make({loading: 'more'}), {
        page: OrderPageStub.make(),
        users: [],
      })
      assert.isUndefined(orderList.loading)
    })
  })

  suite('refresh', () => {
    test('replace orders with page orders and reset offset', () => {
      const orderList = OrderList.refresh(
        OrderListStub.make({list: ['1', '2'].map((id) => OrderListStub.makeOrder({id})), total: 5}),
        {page: OrderPageStub.make({list: OrderRecordStub.makeWithIds('3'), total: 4}), users: []},
      )
      assert.deepEqual(orderList.list.map(({id}) => id), ['3'])
      assert.deepInclude(orderList, {offset: 1, total: 4})
    })

    test('present page orders with their user names', () => {
      const orderList = OrderList.refresh(OrderListStub.make({list: OrderListStub.makeOrders(1)}), {
        page: OrderPageStub.make({list: [OrderRecordStub.make({user: 'userId'})]}),
        users: [UserRecordStub.make({id: 'userId', name: 'Name'})],
      })
      assert.equal(orderList.list[0].userName, 'Name')
    })

    test('stop loading', () => {
      const orderList = OrderList.refresh(OrderListStub.make({loading: 'more'}), {
        page: OrderPageStub.make(),
        users: [],
      })
      assert.isUndefined(orderList.loading)
    })
  })

  suite('set order updating', () => {
    test('mark only the order as updating', () => {
      const orderList = OrderList.setOrderUpdating(
        OrderListStub.make({list: ['1', '2'].map((id) => OrderListStub.makeOrder({id}))}),
        {id: '1', updating: true},
      )
      assert.deepEqual(orderList.list.map(({updating}) => updating), [true, false])
    })

    test('unmark order as updating', () => {
      const orderList = OrderList.setOrderUpdating(
        OrderListStub.make({list: [OrderListStub.makeOrder({id: '1', updating: true})]}),
        {id: '1', updating: false},
      )
      assert.isFalse(orderList.list[0].updating)
    })

    test('reject order, which is not in the list', () => {
      const orderList = OrderListStub.make({list: [OrderListStub.makeOrder({id: '1'})]})
      assertCoreError(() => OrderList.setOrderUpdating(orderList, {id: '2', updating: true}), {
        type: InputError,
        message: 'Order "2" is not in the list',
        code: 'order-not-in-list',
      })
    })
  })

  suite('update order', () => {
    const makeOrderList = () => OrderListStub.make({list: [
      OrderListStub.makeOrder({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
      OrderListStub.makeOrder({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
    ]})

    test('update only the order', () => {
      const orderList = OrderList.updateOrder(makeOrderList(), {
        id: '1',
        updates: {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'},
      })
      assert.deepEqual(orderList, OrderListStub.make({list: [
        OrderListStub.makeOrder({id: '1', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
        OrderListStub.makeOrder({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
      ]}))
    })

    test('reject order, which is being updated', () => {
      const orderList = OrderListStub.make({list: [OrderListStub.makeOrder({id: '1', updating: true})]})
      assertCoreError(() => OrderList.updateOrder(orderList, {id: '1', updates: {paymentStatus: 'paid'}}), {
        type: InputError,
        message: 'Order "1" is being updated',
        code: 'order-is-updating',
      })
    })

    test('reject order, which is not in the list', () => {
      assertCoreError(() => OrderList.updateOrder(makeOrderList(), {id: '3', updates: {}}), {
        type: InputError,
        message: 'Order "3" is not in the list',
        code: 'order-not-in-list',
      })
    })

    ;[undefined, null, 'paid'].forEach((updates) => {
      test(`reject updates, which are not an object: ${JSON.stringify(updates)}`, () => {
        assertCoreError(() => OrderList.updateOrder(makeOrderList(), {id: '1', updates}), {
          type: InputError,
          message: 'Order updates must be an object',
          code: 'invalid-updates',
        })
      })
    })

    test('reject not updatable fields', () => {
      assertCoreError(() => OrderList.updateOrder(makeOrderList(), {
        id: '1',
        updates: {paymentStatus: 'paid', id: '3', sum: 10},
      }), {
        type: InputError,
        message: 'Order list fields are not updatable: id, sum',
        code: 'field-not-updatable',
      })
    })

    test('reject invalid field values', () => {
      assertCoreError(() => OrderList.updateOrder(makeOrderList(), {
        id: '1',
        updates: {paymentStatus: 'refunded', fulfillmentStatus: 'shipped'},
      }), {
        type: InputError,
        message: 'Order list fields have invalid values: paymentStatus, fulfillmentStatus',
        code: 'invalid-field-value',
      })
    })
  })

  suite('remove order', () => {
    test('remove order and shrink offset and total', () => {
      const [first, second] = ['1', '2'].map((id) => OrderListStub.makeOrder({id}))
      const orderList = OrderList.removeOrder(
        OrderListStub.make({list: [first, second], total: 5}),
        '1',
      )
      assert.deepInclude(orderList, {list: [second], offset: 1, total: 4})
    })

    test('reject order, which is not in the list', () => {
      const orderList = OrderListStub.make({list: [OrderListStub.makeOrder({id: '1'})]})
      assertCoreError(() => OrderList.removeOrder(orderList, '2'), {
        type: InputError,
        message: 'Order "2" is not in the list',
        code: 'order-not-in-list',
      })
    })
  })

  suite('has orders', () => {
    test('false for empty list', () => {
      assert.isFalse(OrderList.hasOrders(OrderListStub.make()))
    })

    test('true for list with orders', () => {
      assert.isTrue(OrderList.hasOrders(OrderListStub.make({list: OrderListStub.makeOrders(1)})))
    })
  })

  suite('has order', () => {
    test('true only for order in the list', () => {
      const orderList = OrderListStub.make({list: [OrderListStub.makeOrder({id: '1'})]})
      assert.isTrue(OrderList.hasOrder(orderList, '1'))
      assert.isFalse(OrderList.hasOrder(orderList, '2'))
    })
  })

  suite('is order updating', () => {
    test('true only for updating order', () => {
      const orderList = OrderListStub.make({list: [
        OrderListStub.makeOrder({id: '1', updating: true}),
        OrderListStub.makeOrder({id: '2'}),
      ]})
      assert.isTrue(OrderList.isOrderUpdating(orderList, '1'))
      assert.isFalse(OrderList.isOrderUpdating(orderList, '2'))
      assert.isFalse(OrderList.isOrderUpdating(orderList, '3'))
    })
  })

  suite('get page', () => {
    ;[
      {offset: 0, limit: 5, page: 0},
      {offset: 5, limit: 5, page: 1},
      {offset: 6, limit: 5, page: 2},
      {offset: 4, limit: 5, page: 1},
    ].forEach(({offset, limit, page}) => {
      test(`count loaded pages: offset ${offset}, page size ${limit} → page ${page}`, () => {
        const orderList = OrderListStub.make({limit, offset, list: OrderListStub.makeOrders(offset)})
        assert.equal(OrderList.getPage(orderList), page)
      })
    })
  })

  suite('get total pages', () => {
    ;[
      {total: 0, limit: 5, totalPages: 0},
      {total: 5, limit: 5, totalPages: 1},
      {total: 6, limit: 5, totalPages: 2},
    ].forEach(({total, limit, totalPages}) => {
      test(`${totalPages} for ${total} orders by ${limit}`, () => {
        assert.equal(OrderList.getTotalPages(OrderListStub.make({total, limit})), totalPages)
      })
    })
  })

  suite('is loading', () => {
    test('reflect loading state', () => {
      assert.isFalse(OrderList.isLoading(OrderListStub.make()))
      assert.isTrue(OrderList.isLoading(OrderListStub.make({loading: 'more'})))
    })
  })

  suite('has more', () => {
    test('true, when fewer orders are loaded than total', () => {
      const orderList = OrderListStub.make({list: OrderListStub.makeOrders(2), total: 3})
      assert.isTrue(OrderList.hasMore(orderList))
    })

    test('false, when all orders are loaded', () => {
      const orderList = OrderListStub.make({list: OrderListStub.makeOrders(3), total: 3})
      assert.isFalse(OrderList.hasMore(orderList))
    })

    test('false for empty list', () => {
      assert.isFalse(OrderList.hasMore(OrderListStub.make()))
    })
  })

  suite('can load more', () => {
    test('true, when there are more orders to load', () => {
      assert.isTrue(OrderList.canLoadMore(OrderListStub.make({list: OrderListStub.makeOrders(1), total: 2})))
    })

    test('true after failed loading of more orders, which may be retried', () => {
      const loading = OrderListStub.make({list: OrderListStub.makeOrders(1), total: 2, loading: 'more'})
      assert.isTrue(OrderList.canLoadMore(OrderList.setError(loading, {message: 'Oj vej'})))
    })

    test('false, when all orders are loaded', () => {
      assert.isFalse(OrderList.canLoadMore(OrderListStub.make({list: OrderListStub.makeOrders(2), total: 2})))
    })

    test('false while loading', () => {
      const orderList = OrderListStub.make({list: OrderListStub.makeOrders(1), total: 2, loading: 'more'})
      assert.isFalse(OrderList.canLoadMore(orderList))
    })

    test('false with error', () => {
      const orderList = OrderListStub.make({total: 2, error: {message: 'Oj vej', code: 'code'}})
      assert.isFalse(OrderList.canLoadMore(orderList))
    })
  })
})
