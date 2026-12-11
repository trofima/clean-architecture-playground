import {assert} from 'chai'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {InputError} from '../../errors/input-error.js'
import {OrderListPresentationStub, setupOrderList} from '../test-fixtures.js'
import {DataStoreError} from '../../dependencies/data-store/data-store.js'

suite('Remove order from list', () => {
  test('ask for removal confirmation', async () => {
    const {orderList, notifier} = setupOrderList({
      presentation: OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})]}),
    })

    await orderList.removeOrder('1')

    assert.deepEqual(notifier.confirm.lastCall, ['Are you sure you want to remove this order?', {type: 'danger'}])
  })

  test('mark order as updating', async () => {
    const {orderList, presentation, notifier, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({list: [
        OrderListPresentationStub.makeOrder({id: '1', updating: false}),
        OrderListPresentationStub.makeOrder({id: '2', updating: false}),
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
    const order1 = OrderListPresentationStub.makeOrder({id: '1'})
    const order2 = OrderListPresentationStub.makeOrder({id: '2'})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 2, total: 3, list: [order1, order2]}),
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
    const order = OrderListPresentationStub.makeOrder({id: '1'})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 1, total: 2, list: [order]}),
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
    const order = OrderListPresentationStub.makeOrder({id: '1', updating: false})
    const {orderList, presentation, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 1, list: [order]}),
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
    const order = OrderListPresentationStub.makeOrder({id: '1', updating: false})
    const {orderList, dataStore, notifier} = setupOrderList({
      presentation: OrderListPresentationStub.make({offset: 1, list: [order]}),
    })
    notifier.confirm.returns(true)

    dataStore.remove.fails(new DataStoreError('Oj vej', {code: '001'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vej'}])

    dataStore.remove.fails(new DataStoreError('Oj vavoj', {code: '100'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vavoj'}])
  })

  test('reject removing order, which is not in the list', async () => {
    const {orderList, presentation, notifier, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})], offset: 1, total: 1}),
    })
    const initialPresentation = presentation.get()

    await assertCoreErrorAsync(() => orderList.removeOrder('unknownId'), {
      type: InputError,
      message: 'Order "unknownId" is not in the list',
      code: 'order-not-in-list',
    })
    assert.isFalse(notifier.confirm.called)
    assert.isFalse(dataStore.remove.called)
    assert.deepEqual(presentation.get(), initialPresentation)
  })

  test('reject removing order, which is being removed', async () => {
    const {orderList, notifier, dataStore} = setupOrderList({
      presentation: OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})], offset: 1, total: 1}),
    })
    notifier.confirm.defer()
    dataStore.remove.defer()
    const removing = orderList.removeOrder('1')
    await notifier.confirm.resolve(0, true)

    await assertCoreErrorAsync(() => orderList.removeOrder('1'), {
      type: InputError,
      message: 'Order "1" is being updated',
      code: 'order-is-updating',
    })
    assert.equal(dataStore.remove.callCount, 1)
    await dataStore.remove.resolve(0)
    await removing
  })

  suite('when order list is rendered again during removal', () => {
    const setupRerendered = () => setupOrderList({
      presentation: OrderListPresentationStub.make({list: [OrderListPresentationStub.makeOrder({id: '1'})]}),
    })

    test('do not remove order, which is no longer listed after confirmation', async () => {
      const {orderList, presentation, dataStore, notifier} = setupRerendered()
      notifier.confirm.defer()

      const removing = orderList.removeOrder('1')
      await orderList.render()
      const rerendered = presentation.get()
      await notifier.confirm.resolve(0, true)
      await removing

      assert.isFalse(dataStore.remove.called)
      assert.isFalse(notifier.showNotification.called)
      assert.deepEqual(presentation.get(), rerendered)
    })

    test('keep rerendered list, when removal succeeded', async () => {
      const {orderList, presentation, dataStore, notifier} = setupRerendered()
      notifier.confirm.defer()
      dataStore.remove.defer()

      const removing = orderList.removeOrder('1')
      await notifier.confirm.resolve(0, true)
      await orderList.render()
      const rerendered = presentation.get()
      await dataStore.remove.resolve(0)
      await removing

      assert.deepEqual(dataStore.remove.theOnlyCall, ['order', '1'])
      assert.isFalse(notifier.showNotification.called)
      assert.deepEqual(presentation.get(), rerendered)
    })

    test('keep rerendered list and show notification, when removal failed', async () => {
      const {orderList, presentation, dataStore, notifier} = setupRerendered()
      notifier.confirm.defer()
      dataStore.remove.defer()

      const removing = orderList.removeOrder('1')
      await notifier.confirm.resolve(0, true)
      await orderList.render()
      const rerendered = presentation.get()
      await dataStore.remove.reject(0, new DataStoreError('Oj vej', {code: '001'}))
      await removing

      assert.deepEqual(notifier.showNotification.theOnlyCall, [{type: 'error', message: 'Oj vej'}])
      assert.deepEqual(presentation.get(), rerendered)
    })
  })
})
