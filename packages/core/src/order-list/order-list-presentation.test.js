import {assert} from 'chai'
import {OrderListPresentation} from './order-list-presentation.js'
import {OrderListStub} from './test-fixtures.js'

suite('order list presentation', () => {
  suite('from order list', () => {
    test('present loaded orders', () => {
      const list = OrderListStub.makeOrders(2)
      const orderList = OrderListStub.make({limit: 2, offset: 2, total: 5, list})
      assert.deepEqual(OrderListPresentation.fromOrderList(orderList), {
        orders: list,
        total: 5,
        page: 1,
        pageSize: 2,
        loading: false,
        hasMore: true,
        canLoadMore: true,
        error: undefined,
      })
    })

    test('present loading of first page', () => {
      assert.deepInclude(OrderListPresentation.fromOrderList(OrderListStub.make({loading: true})), {
        orders: [],
        loading: true,
      })
    })

    test('present loading of more orders', () => {
      const orderList = OrderListStub.make({loading: true, list: OrderListStub.makeOrders(1), total: 3})
      assert.deepInclude(OrderListPresentation.fromOrderList(orderList), {
        loading: true,
        hasMore: true,
        canLoadMore: false,
      })
    })

    test('present empty list', () => {
      assert.deepInclude(OrderListPresentation.fromOrderList(OrderListStub.make()), {orders: [], total: 0, hasMore: false, canLoadMore: false})
    })

    test('present failure', () => {
      const error = {message: 'Oj vej', code: 'code'}
      assert.deepInclude(OrderListPresentation.fromOrderList(OrderListStub.make({error, total: 2})), {error, canLoadMore: false})
    })

    test('present all orders loaded', () => {
      const orderList = OrderListStub.make({list: OrderListStub.makeOrders(3), total: 3})
      assert.deepInclude(OrderListPresentation.fromOrderList(orderList), {hasMore: false, canLoadMore: false})
    })
  })
})
