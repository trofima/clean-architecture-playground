import {assert} from 'chai'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {InputError} from '../../errors/input-error.js'
import {DataStoreError} from '../../dependencies/data-store/data-store.js'
import {OrderListPresentationStub, setupOrderList} from '../test-fixtures.js'
import {OrderRecordStub, UserRecordStub, OrderPageStub} from '../../dependencies/data-store/test-fixtures.js'

suite('update order list', () => {
  test('present empty list', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 0, limit: 20}),
    })
    dataStore.get.defer()

    const updating = orderList.update()
    assert.deepEqual(presentation.get(), {loading: true, list: [], error: undefined, offset: 0, limit: 20, total: 0})
    assert.deepEqual(dataStore.get.lastCall.slice(0, 2), ['orders', {offset: 0, limit: 20}])

    await dataStore.get.resolve(0, OrderPageStub.make({list: [], total: 0}))
    await updating
    assert.deepEqual(presentation.get(), {loading: false, list: [], error: undefined, offset: 0, limit: 20, total: 0})
  })

  ;[
    {message: 'Oj vej', code: '001'},
    {message: 'Oj vavoj', code: '100'},
  ].forEach(({message, code}) => {
    test('present error, when data getting failed and list is empty', async () => {
      const {orderList, presentation, dataStore} = setupOrderList()
      dataStore.get.fails(new DataStoreError(message, {code}))

      await orderList.update()

      assert.deepInclude(presentation.get(), {
        loading: false,
        error: {message, code},
      })
    })
  })

  ;[{
    page: OrderPageStub.makeCorrupted({total: -1}),
    users: [],
    message: 'Invalid order page record: has invalid fields: total',
  }, {
    page: OrderPageStub.make({list: [OrderRecordStub.make()]}),
    users: [UserRecordStub.makeCorrupted({name: null})],
    message: 'Invalid user record: has invalid fields: name',
  }, {
    page: OrderPageStub.make({list: [OrderRecordStub.make()]}),
    users: undefined,
    message: 'Invalid user records: is not a list',
  }].forEach(({page, users, message}) => {
    test('present error, when data store returns invalid data', async () => {
      const {orderList, presentation, dataStore} = setupOrderList()
      dataStore.get.forArg(0, 'orders').returns(page)
      dataStore.get.forArg(0, 'users').returns(users)

      await orderList.update()

      assert.deepInclude(presentation.get(), {
        loading: false,
        error: {message, code: 'invalid-record'},
      })
    })
  })

  test('hide error from previous loading', async () => {
    const {orderList, presentation, dataStore} = setupOrderList()
    dataStore.get.defer()

    const firstUpdating = orderList.update()
    await dataStore.get.reject(0, new DataStoreError('Oj vej', {code: '001'}))
    await firstUpdating
    assert.deepInclude(presentation.get(), {
      loading: false,
      error: {
        message: 'Oj vej',
        code: '001',
      },
    })

    const secondUpdating = orderList.update()
    assert.deepInclude(presentation.get(), {
      loading: true,
      error: undefined,
    })

    await dataStore.get.resolve(1, OrderPageStub.make())
    await secondUpdating
  })

  ;[
    {message: 'Oj vej', code: '001'},
    {message: 'Oj vavoj', code: '100'},
  ].forEach(({message, code}) => {
    test('show error notification, when data getting failed and list is not empty', async () => {
      const {orderList, presentation, dataStore, notifier} = setupOrderList({
        presentation: OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder()]}),
      })
      dataStore.get.fails(new DataStoreError(message, {code}))

      await orderList.update()

      assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message}])
      assert.deepInclude(presentation.get(), {loading: false, error: undefined})
    })
  })

  ;[{
    initialMetadata: {offset: 0, limit: 1},
    orderCount: 1,
    total: 1,
    offset: 1,
  }, {
    initialMetadata: {offset: 1, limit: 2},
    orderCount: 2,
    total: 3,
    offset: 3,
  }].forEach(({initialMetadata, orderCount, offset, total}) => {
    test('update order list meta data', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make(initialMetadata),
      })
      dataStore.get
        .for('orders', initialMetadata)
        .returns(OrderPageStub.make({list: OrderRecordStub.makeMany(orderCount), total}))

      await orderList.update()

      assert.deepInclude(presentation.get(), {offset, total})
    })
  })

  ;[{
    orderData: {
      id: 'id',
      createdDate: '2023-11-12T08:12:01.010Z',
      user: 'userId',
      sum: 0.5,
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
    },
    userData: {id: 'userId', name: 'User Name'},
  }, {
    orderData: {
      id: 'anotherId',
      createdDate: '2024-07-10T11:55:20.390Z',
      user: 'anotherUserId',
      sum: 5.6,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
    },
    userData: {id: 'anotherUserId', name: 'another user name'},
  }].forEach(({orderData, userData}) => {
    test('present order data', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({offset: 0, limit: 1}),
      })
      dataStore.get.for('orders', {offset: 0, limit: 1})
        .returns(OrderPageStub.make({list: [OrderRecordStub.make(orderData)]}))
      dataStore.get.for('users', [userData.id])
        .returns([UserRecordStub.make((userData))])

      await orderList.update()

      assert.deepEqual(presentation.get().list, [{
        id: orderData.id,
        createdDate: orderData.createdDate,
        sum: orderData.sum,
        paymentStatus: orderData.paymentStatus,
        fulfillmentStatus: orderData.fulfillmentStatus,
        user: userData.name,
        updating: false,
      }])
    })
  })

  test('present all orders data', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 0, limit: 1}),
    })
    dataStore.get.for('orders', {offset: 0, limit: 1}).returns(OrderPageStub.make({
      list: [OrderRecordStub.make({
        id: 'id',
        createdDate: '2023-11-12T08:12:01.010Z',
        user: 'userId',
        sum: 0.5,
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
      }), OrderRecordStub.make({
        id: 'anotherId',
        createdDate: '2024-07-10T11:55:20.390Z',
        user: 'anotherUserId',
        sum: 5.6,
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
      })],
    }))
    dataStore.get
      .for('users', ['userId', 'anotherUserId'])
      .returns([
        UserRecordStub.make({id: 'userId', name: 'user name'}),
        UserRecordStub.make({id: 'anotherUserId', name: 'another user name'}),
      ])

    await orderList.update()

    assert.deepEqual(presentation.get().list, [{
      id: 'id',
      createdDate: '2023-11-12T08:12:01.010Z',
      user: 'user name',
      sum: 0.5,
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      updating: false,
    }, {
      id: 'anotherId',
      createdDate: '2024-07-10T11:55:20.390Z',
      user: 'another user name',
      sum: 5.6,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      updating: false,
    }])
  })

  test('present orders of the same user', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 0, limit: 1}),
    })
    dataStore.get
      .for('orders', {offset: 0, limit: 1})
      .returns(OrderPageStub.make({
        list: [OrderRecordStub.make({user: 'userId'}), OrderRecordStub.make({user: 'userId'})],
      }))
    dataStore.get.for('users', ['userId']).returns([UserRecordStub.make({id: 'userId', name: 'user name'})])

    await orderList.update()

    assert.deepEqual(presentation.get().list.at(0).user, 'user name')
    assert.deepEqual(presentation.get().list.at(1).user, 'user name')
    assert.deepEqual(dataStore.get.lastCall.slice(0, 2), ['users', ['userId']])
    assert.deepEqual(dataStore.get.callCount, 2)
  })

  test('loads more items to list by default', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 0, limit: 1}),
    })
    dataStore.get.for('orders', {offset: 0, limit: 1}).returns(OrderPageStub.make({
      list: [OrderRecordStub.make({id: 'id'})],
    }))
    dataStore.get.for('orders', {offset: 1, limit: 1}).returns(OrderPageStub.make({
      list: [OrderRecordStub.make({id: 'anotherId'})],
    }))

    await orderList.update()
    const {list: listAfterFirstUpdate} = presentation.get()
    assert.equal(listAfterFirstUpdate.length, 1)
    assert.equal(listAfterFirstUpdate.at(0).id, 'id')

    await orderList.update()
    const {list: listAfterSecondUpdate} = presentation.get()
    assert.equal(listAfterSecondUpdate.length, 2)
    assert.equal(listAfterSecondUpdate.at(0).id, 'id')
    assert.equal(listAfterSecondUpdate.at(1).id, 'anotherId')
  })

  ;[{
    initialOrder: {paymentStatus: 'unpaid'},
    updatedOrder: {paymentStatus: 'paid'},
  }, {
    initialOrder: {fulfillmentStatus: 'pending'},
    updatedOrder: {fulfillmentStatus: 'fulfilled'},
  }, {
    initialOrder: {paymentStatus: 'unpaid', fulfillmentStatus: 'pending'},
    updatedOrder: {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'},
  }].forEach(({initialOrder, updatedOrder}) => {
    test('refresh order list item', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({
          offset: 1,
          limit: 1,
          list: [OrderListPresentationStub.makeOrder(initialOrder)],
        }),
      })
      dataStore.get.for('orders', {offset: 0, limit: 1})
        .returns(OrderPageStub.make({list: [OrderRecordStub.make(updatedOrder)]}))

      await orderList.update({refresh: true})

      const {list} = presentation.get()
      assert.deepInclude(list.at(0), updatedOrder)
    })
  })

  test('refresh all order list items', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({
        offset: 2,
        limit: 1,
        list: [
          OrderListPresentationStub.makeOrder({paymentStatus: 'unpaid'}),
          OrderListPresentationStub.makeOrder({fulfillmentStatus: 'pending'}),
        ],
      }),
    })
    dataStore.get.for('orders', {offset: 0, limit: 2}).returns(OrderPageStub.make({
      list: [
        OrderRecordStub.make({paymentStatus: 'paid'}),
        OrderRecordStub.make({fulfillmentStatus: 'fulfilled'}),
      ],
    }))

    await orderList.update({refresh: true})

    const {list} = presentation.get()
    assert.deepInclude(list.at(0), {paymentStatus: 'paid'})
    assert.deepInclude(list.at(1), {fulfillmentStatus: 'fulfilled'})
  })

  ;[
    {currentOffset: 2},
    {currentOffset: 3},
  ].forEach(({currentOffset}) => {
    test('refresh order list of different length', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({
          offset: currentOffset,
          limit: 1,
          list: OrderListPresentationStub.makeOrders(currentOffset),
        }),
      })
      dataStore.get.for('orders', {offset: 0, limit: currentOffset}).returns(OrderPageStub.make({
        list: OrderRecordStub.makeMany(currentOffset),
      }))

      await orderList.update({refresh: true})

      const {list, offset} = presentation.get()
      assert.equal(list.length, currentOffset)
      assert.equal(offset, currentOffset)
    })
  })

  test('reject updating, while order list is loading', async () => {
    const {orderList, dataStore} = setupOrderList({presentation: OrderListPresentationStub.make({limit: 1})})
    dataStore.get.defer()
    const updating = orderList.update()

    await assertCoreErrorAsync(() => orderList.update(), {
      type: InputError,
      message: 'Order list is already loading',
      code: 'order-list-is-loading',
    })
    assert.equal(dataStore.get.callCount, 1)
    await dataStore.get.resolve(0, OrderPageStub.make())
    await updating
  })

  test('refresh empty order list with first page', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({presentation: OrderListPresentationStub.make({limit: 2})})
    dataStore.get.for('orders', {offset: 0, limit: 2})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 5}))

    await orderList.update({refresh: true})

    const {list, offset} = presentation.get()
    assert.equal(list.length, 2)
    assert.equal(offset, 2)
  })

  test('continue after refreshed orders, when loading more', async () => {
    const {orderList, presentation, dataStore} = setupOrderList({presentation: OrderListPresentationStub.make({limit: 2})})
    dataStore.get.for('orders', {offset: 0, limit: 2})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 5}))
    dataStore.get.for('orders', {offset: 2, limit: 2})
      .returns(OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 5}))

    await orderList.update({refresh: true})
    await orderList.update()

    const {list, offset} = presentation.get()
    assert.equal(list.length, 4)
    assert.equal(offset, 4)
  })

  suite('aborting', () => {
    const ids = (presentation) => presentation.get().list.map(({id}) => id)
    const makePage = (...ids) => OrderPageStub.make({list: ids.map((id) => OrderRecordStub.make({id})), total: 10})

    test('pass abort signal to data store requests', async () => {
      const {orderList, dataStore} = setupOrderList()
      dataStore.get.forArg(0, 'orders').returns(makePage('1'))

      await orderList.update()

      const [[, , ordersSignal], [, , usersSignal]] = dataStore.get.calls
      assert.instanceOf(ordersSignal, AbortSignal)
      assert.strictEqual(usersSignal, ordersSignal)
      assert.isFalse(ordersSignal.aborted)
    })

    ;[{}, {refresh: true}].forEach((options) => {
      test(`abort ${options.refresh ? 'refreshing' : 'loading'}, when refreshing`, async () => {
        const {orderList, dataStore} = setupOrderList()
        dataStore.get.defer()
        const updating = orderList.update(options)

        const refreshing = orderList.update({refresh: true})

        const [[, , abortedSignal], [, , signal]] = dataStore.get.calls
        assert.isTrue(abortedSignal.aborted)
        assert.isFalse(signal.aborted)
        await dataStore.get.resolve(0, OrderPageStub.make())
        await dataStore.get.resolve(1, OrderPageStub.make())
        await Promise.all([updating, refreshing])
      })
    })

    test('reject loading next page, while refreshing', async () => {
      const {orderList, dataStore} = setupOrderList()
      dataStore.get.defer()
      const refreshing = orderList.update({refresh: true})

      await assertCoreErrorAsync(() => orderList.update(), {
        type: InputError,
        message: 'Order list is already loading',
        code: 'order-list-is-loading',
      })
      const [, , signal] = dataStore.get.theOnlyCall
      assert.isFalse(signal.aborted)
      await dataStore.get.resolve(0, OrderPageStub.make())
      await refreshing
    })

    test('ignore aborted page, which arrives after refreshed one', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({limit: 2, list: ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))}),
      })
      dataStore.get.defer()
      const loading = orderList.update()
      const refreshing = orderList.update({refresh: true})

      await dataStore.get.resolve(1, makePage('refreshed1', 'refreshed2'))
      await dataStore.get.resolve(2, [])
      await refreshing
      await dataStore.get.resolve(0, makePage('stale'))
      await loading

      assert.deepEqual(ids(presentation), ['refreshed1', 'refreshed2'])
      assert.deepInclude(presentation.get(), {offset: 2, loading: false})
    })

    test('ignore aborted page, which arrives before refreshed one', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({limit: 2, list: ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))}),
      })
      dataStore.get.defer()
      const loading = orderList.update()
      const refreshing = orderList.update({refresh: true})

      await dataStore.get.resolve(0, makePage('stale'))
      await loading
      assert.deepEqual(ids(presentation), ['1', '2'])
      assert.isTrue(presentation.get().loading)

      await dataStore.get.resolve(1, makePage('refreshed1', 'refreshed2'))
      await dataStore.get.resolve(2, [])
      await refreshing

      assert.deepEqual(ids(presentation), ['refreshed1', 'refreshed2'])
      assert.deepInclude(presentation.get(), {offset: 2, loading: false})
    })

    test('ignore aborted page, when refreshed while loading its users', async () => {
      const {orderList, presentation, dataStore} = setupOrderList({
        presentation: OrderListPresentationStub.make({limit: 2, list: ['1', '2'].map((id) => OrderListPresentationStub.makeOrder({id}))}),
      })
      dataStore.get.defer()

      const loading = orderList.update()
      const stalePage = dataStore.get.resolve(0, makePage('stale'))
      await stalePage
      const refreshing = orderList.update({refresh: true})
      const stalePageUsers = dataStore.get.resolve(1, [])
      await stalePageUsers
      await loading

      assert.deepEqual(ids(presentation), ['1', '2'])

      const refreshedPage = dataStore.get.resolve(2, makePage('refreshed'))
      await refreshedPage
      const refreshedPageUsers = dataStore.get.resolve(3, [])
      await refreshedPageUsers
      await refreshing

      assert.deepEqual(ids(presentation), ['refreshed'])
    })

    test('ignore failure of aborted request', async () => {
      const {orderList, presentation, dataStore, notifier} = setupOrderList({
        presentation: OrderListPresentationStub.make({list: OrderListPresentationStub.makeOrders(2)}),
      })
      dataStore.get.defer()
      const loading = orderList.update()
      const refreshing = orderList.update({refresh: true})

      await dataStore.get.reject(0, new DataStoreError('Oj vej', {code: '001'}))
      await loading

      assert.isFalse(notifier.showNotification.called)
      assert.deepInclude(presentation.get(), {error: undefined, loading: true})
      await dataStore.get.resolve(1, OrderPageStub.make())
      await refreshing
    })
  })
})
