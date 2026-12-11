import {assert} from 'chai'
import {InputError} from '../errors/input-error.js'
import {assertCoreError} from '../errors/test-fixtures.js'
import {OrderListPresentation} from './order-list-presentation.js'
import {OrderListPresentationStub} from './test-fixtures.js'
import {OrderRecordStub} from '../dependencies/data-store/test-fixtures.js'

suite('order list presentation', () => {
  suite('make', () => {
    test('make empty order list with default limit', () => {
      assert.deepEqual(OrderListPresentation.make(), {
        loading: false,
        error: undefined,
        list: [],
        offset: 0,
        limit: 5,
        total: 0,
      })
    })

    test('use requested limit', () => {
      assert.equal(OrderListPresentation.make({limit: 20}).limit, 20)
    })

    ;[0, -1, 1.5, '5', null].forEach((limit) => {
      test(`reject invalid limit: ${JSON.stringify(limit)}`, () => {
        assertCoreError(() => OrderListPresentation.make({limit}), {
          type: InputError,
          message: 'Limit must be a positive integer',
          code: 'invalid-limit',
        })
      })
    })
  })

  suite('make order', () => {
    test('pick order list fields', () => {
      const order = OrderListPresentation.makeOrder({...OrderRecordStub.make(), user: 'User Name'})
      assert.deepEqual(order, {
        id: 'orderId',
        createdDate: '2024-01-01T00:00:00.000Z',
        user: 'User Name',
        sum: 0,
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        updating: false,
      })
    })
  })

  suite('get read options', () => {
    test('read next page', () => {
      const orderList = OrderListPresentationStub.make({limit: 2, list: OrderListPresentationStub.makeOrders(4)})
      assert.deepEqual(OrderListPresentation.getReadOptions(orderList), {offset: 4, limit: 2})
    })

    test('read all loaded orders, when refreshing', () => {
      const orderList = OrderListPresentationStub.make({limit: 2, list: OrderListPresentationStub.makeOrders(4)})
      assert.deepEqual(OrderListPresentation.getReadOptions(orderList, {refresh: true}), {offset: 0, limit: 4})
    })

    test('read at least one page, when refreshing', () => {
      const orderList = OrderListPresentationStub.make({limit: 2, list: OrderListPresentationStub.makeOrders(1)})
      assert.deepEqual(OrderListPresentation.getReadOptions(orderList, {refresh: true}), {offset: 0, limit: 2})
    })

    test('read first page, when refreshing empty list', () => {
      assert.deepEqual(
        OrderListPresentation.getReadOptions(OrderListPresentation.make(), {refresh: true}),
        {offset: 0, limit: 5},
      )
    })
  })

  suite('set loading', () => {
    test('set loading state', () => {
      assert.isTrue(OrderListPresentation.setLoading(OrderListPresentation.make(), true).loading)
      assert.isFalse(OrderListPresentation.setLoading(OrderListPresentationStub.make({loading: true}), false).loading)
    })

    test('clear error', () => {
      const failed = OrderListPresentationStub.make({error: {message: 'Oj vej', code: 'code'}})
      assert.isUndefined(OrderListPresentation.setLoading(failed, true).error)
    })
  })

  suite('set error', () => {
    test('present error of empty list and stop loading', () => {
      const orderList = OrderListPresentation.setError(
        OrderListPresentationStub.make({loading: true}),
        {message: 'Oj vej', code: 'code', stack: 'stack'},
      )
      assert.deepEqual(orderList.error, {message: 'Oj vej', code: 'code'})
      assert.isFalse(orderList.loading)
    })

    test('do not present error over loaded orders', () => {
      const orderList = OrderListPresentation.setError(
        OrderListPresentationStub.make({loading: true, list: OrderListPresentationStub.makeOrders(1)}),
        {message: 'Oj vej', code: 'code'},
      )
      assert.isUndefined(orderList.error)
      assert.isFalse(orderList.loading)
    })
  })

  suite('update', () => {
    test('append loaded page', () => {
      const [first, second] = ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))
      const orderList = OrderListPresentation.update(
        OrderListPresentationStub.make({list: [first], total: 5}),
        {list: [second], total: 6},
      )
      assert.deepInclude(orderList, {list: [first, second], offset: 2, total: 6})
    })

    test('replace orders, when refreshing', () => {
      const [first, second, third] = ['1', '2', '3'].map((id) => OrderListPresentationStub.makeOrder({id}))
      const orderList = OrderListPresentation.update(
        OrderListPresentationStub.make({list: [first, second], total: 5}),
        {list: [third], total: 4, refresh: true},
      )
      assert.deepInclude(orderList, {list: [third], offset: 1, total: 4})
    })

    test('stop loading', () => {
      const orderList = OrderListPresentation.update(OrderListPresentationStub.make({loading: true}), {list: [], total: 0})
      assert.isFalse(orderList.loading)
    })
  })

  suite('set order updating', () => {
    test('mark only the order as updating', () => {
      const orderList = OrderListPresentation.setOrderUpdating(
        OrderListPresentationStub.make({list: ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))}),
        {id: '1', updating: true},
      )
      assert.deepEqual(orderList.list.map(({updating}) => updating), [true, false])
    })

    test('unmark order as updating', () => {
      const orderList = OrderListPresentation.setOrderUpdating(
        OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1', updating: true})]}),
        {id: '1', updating: false},
      )
      assert.isFalse(orderList.list[0].updating)
    })

    test('reject order, which is not in the list', () => {
      const orderList = OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})]})
      assertCoreError(() => OrderListPresentation.setOrderUpdating(orderList, {id: '2', updating: true}), {
        type: InputError,
        message: 'Order "2" is not in the list',
        code: 'order-not-in-list',
      })
    })
  })

  suite('update order', () => {
    const makeOrderList = () => OrderListPresentationStub.make({list: [
      OrderListPresentationStub.makeOrder({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
      OrderListPresentationStub.makeOrder({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
    ]})

    test('update only the order', () => {
      const orderList = OrderListPresentation.updateOrder(makeOrderList(), {
        id: '1',
        updates: {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'},
      })
      assert.deepInclude(orderList.list[0], {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
      assert.deepEqual(orderList.list[1], makeOrderList().list[1])
    })

    test('reject order, which is not in the list', () => {
      assertCoreError(() => OrderListPresentation.updateOrder(makeOrderList(), {id: '3', updates: {}}), {
        type: InputError,
        message: 'Order "3" is not in the list',
        code: 'order-not-in-list',
      })
    })

    ;[undefined, null, 'paid', ['paid']].forEach((updates) => {
      test(`reject updates, which are not an object: ${JSON.stringify(updates)}`, () => {
        assertCoreError(() => OrderListPresentation.updateOrder(makeOrderList(), {id: '1', updates}), {
          type: InputError,
          message: 'Order updates must be an object',
          code: 'invalid-updates',
        })
      })
    })

    test('reject not updatable fields', () => {
      assertCoreError(() => OrderListPresentation.updateOrder(makeOrderList(), {
        id: '1',
        updates: {paymentStatus: 'paid', id: '3', sum: 10},
      }), {
        type: InputError,
        message: 'Order list fields are not updatable: id, sum',
        code: 'field-not-updatable',
      })
    })

    test('reject invalid field values', () => {
      assertCoreError(() => OrderListPresentation.updateOrder(makeOrderList(), {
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
      const [first, second] = ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))
      const orderList = OrderListPresentation.removeOrder(
        OrderListPresentationStub.make({list: [first, second], total: 5}),
        '1',
      )
      assert.deepInclude(orderList, {list: [second], offset: 1, total: 4})
    })

    test('reject order, which is not in the list', () => {
      const orderList = OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})]})
      assertCoreError(() => OrderListPresentation.removeOrder(orderList, '2'), {
        type: InputError,
        message: 'Order "2" is not in the list',
        code: 'order-not-in-list',
      })
    })
  })

  suite('has orders', () => {
    test('false for empty list', () => {
      assert.isFalse(OrderListPresentation.hasOrders(OrderListPresentation.make()))
    })

    test('true for list with orders', () => {
      assert.isTrue(OrderListPresentation.hasOrders(OrderListPresentationStub.make({list: OrderListPresentationStub.makeOrders(1)})))
    })
  })

  suite('has order', () => {
    test('true only for order in the list', () => {
      const orderList = OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})]})
      assert.isTrue(OrderListPresentation.hasOrder(orderList, '1'))
      assert.isFalse(OrderListPresentation.hasOrder(orderList, '2'))
    })
  })

  suite('is order updating', () => {
    test('true only for updating order', () => {
      const orderList = OrderListPresentationStub.make({list: [
        OrderListPresentationStub.makeOrder({id: '1', updating: true}),
        OrderListPresentationStub.makeOrder({id: '2'}),
      ]})
      assert.isTrue(OrderListPresentation.isOrderUpdating(orderList, '1'))
      assert.isFalse(OrderListPresentation.isOrderUpdating(orderList, '2'))
      assert.isFalse(OrderListPresentation.isOrderUpdating(orderList, '3'))
    })
  })

  suite('is loading', () => {
    test('reflect loading state', () => {
      assert.isFalse(OrderListPresentation.isLoading(OrderListPresentation.make()))
      assert.isTrue(OrderListPresentation.isLoading(OrderListPresentationStub.make({loading: true})))
    })
  })
})
