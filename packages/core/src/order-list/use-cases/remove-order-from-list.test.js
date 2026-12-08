import {assert} from 'chai'
import {OrderListPresentation} from '../entities/order-list-presentation.js'
import {setupOrderList} from '../../dependencies/test-utilities.js'
import {DataStoreError} from '../../dependencies/index.js'

suite('Remove order from list', () => {
  test('ask for removal confirmation', async () => {
    const {orderList, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({list: [OrderListPresentation.makeOrder({id: '1'})]}),
    })

    await orderList.removeOrder('1')

    assert.deepEqual(notifier.confirm.lastCall, ['Are you sure you want to remove this order?', {type: 'danger'}])
  })

  test('mark order as updating', async () => {
    const {orderList, presentation, notifier, dataStore} = setupOrderList({
      presentation: OrderListPresentation.make({list: [
        OrderListPresentation.makeOrder({id: '1', updating: false}),
        OrderListPresentation.makeOrder({id: '2', updating: false}),
      ]}),
    })
    notifier.confirm.defer()
    dataStore.remove.defer()

    orderList.removeOrder('1')
    orderList.removeOrder('2')
    await notifier.confirm.resolve(0, true)
    await notifier.confirm.resolve(1, true)

    const {list: [order1, order2]} = presentation.get()
    assert.equal(order1.updating, true)
    assert.equal(order2.updating, true)

    await Promise.all([dataStore.remove.resolve(0), dataStore.remove.resolve(1)])
  })

  test('remove order, when confirmed', async () => {
    const order1 = OrderListPresentation.makeOrder({id: '1'})
    const order2 = OrderListPresentation.makeOrder({id: '2'})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({offset: 2, total: 3, list: [order1, order2]}),
    })
    notifier.confirm.returns(true)

    await orderList.removeOrder('1')

    assert.deepEqual(dataStore.remove.lastCall, ['order', '1'])
    assert.deepInclude(presentation.get(), {
      list: [order2],
      offset: 1,
      total: 2,
    })

    await orderList.removeOrder('2')

    assert.deepEqual(dataStore.remove.lastCall, ['order', '2'])
    assert.deepInclude(presentation.get(), {
      list: [],
      offset: 0,
      total: 1,
    })
  })

  test('do not remove order, when not confirmed', async () => {
    const order = OrderListPresentation.makeOrder({id: '1'})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({offset: 1, total: 2, list: [order]}),
    })
    notifier.confirm.returns(false)

    await orderList.removeOrder('1')

    assert.deepEqual(dataStore.remove.called, false)
    assert.deepInclude(presentation.get(), {
      list: [order],
      offset: 1,
      total: 2,
    })
  })

  test('do not remove order, when data store operation failed', async () => {
    const order = OrderListPresentation.makeOrder({id: '1', updating: false})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({offset: 1, list: [order]}),
    })
    notifier.confirm.returns(true)
    dataStore.remove.fails(new DataStoreError('Oj vej', {code: '001'}))

    await orderList.removeOrder('1')

    assert.deepInclude(presentation.get(), {
      list: [order],
      offset: 1,
    })
  })

  test('show notification, when data store operation failed', async () => {
    const order = OrderListPresentation.makeOrder({id: '1', updating: false})
    const {orderList, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({offset: 1, list: [order]}),
    })
    notifier.confirm.returns(true)

    dataStore.remove.fails(new DataStoreError('Oj vej', {code: '001'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vej'}])

    dataStore.remove.fails(new DataStoreError('Oj vavoj', {code: '100'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vavoj'}])
  })
})
