import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {InputError} from '../../errors/input-error.js'
import {setupRenderedOrderList} from '../test-fixtures.js'
import {OrderStoreError} from '../../dependencies/order-store/order-store.js'

suite('Remove order from list', () => {
  const ids = (presentation) => presentation.get().orders.map(({id}) => id)

  test('ask for removal confirmation', async () => {
    const {orderList, notifier} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})

    await orderList.removeOrder('1')

    assert.deepEqual(notifier.confirm.lastCall, ['Are you sure you want to remove this order?', {type: 'danger'}])
  })

  test('mark order as updating', async () => {
    const {orderList, presentation, notifier, orderStore} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1', '2')})
    notifier.confirm.defer()
    orderStore.removeOrder.defer()

    orderList.removeOrder('1')
    orderList.removeOrder('2')
    await notifier.confirm.resolve(0, true)
    await notifier.confirm.resolve(1, true)

    const {orders: [order1, order2]} = presentation.get()
    assert.equal(order1.updating, true)
    assert.equal(order2.updating, true)

    await Promise.all([orderStore.removeOrder.resolve(0), orderStore.removeOrder.resolve(1)])
  })

  test('remove order, when confirmed', async () => {
    const {orderList, presentation, orderStore, notifier} = await setupRenderedOrderList({
      orders: OrderRecordStub.makeWithIds('1', '2'),
      total: 3,
    })
    notifier.confirm.returns(true)

    await orderList.removeOrder('1')

    assert.deepEqual(orderStore.removeOrder.lastCall, ['1'])
    assert.deepEqual(ids(presentation), ['2'])
    assert.equal(presentation.get().total, 2)

    await orderList.removeOrder('2')

    assert.deepEqual(orderStore.removeOrder.lastCall, ['2'])
    assert.deepEqual(ids(presentation), [])
    assert.equal(presentation.get().total, 1)
  })

  test('load next page after remaining orders, when loading more after removal', async () => {
    const {orderList, orderStore, notifier} = await setupRenderedOrderList({
      orders: OrderRecordStub.makeWithIds('1', '2'),
      total: 5,
      pageSize: 2,
    })
    notifier.confirm.returns(true)

    await orderList.removeOrder('1')
    await orderList.update()

    assert.deepEqual(orderStore.listOrders.lastCall[0], {offset: 1, limit: 2})
  })

  test('do not remove order, when not confirmed', async () => {
    const {orderList, presentation, orderStore, notifier} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    const renderedPresentation = presentation.get()
    notifier.confirm.returns(false)

    await orderList.removeOrder('1')

    assert.isFalse(orderStore.removeOrder.called)
    assert.deepEqual(presentation.get(), renderedPresentation)
  })

  test('do not remove order, when data store operation failed', async () => {
    const {orderList, presentation, orderStore, notifier} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    const renderedPresentation = presentation.get()
    notifier.confirm.returns(true)
    orderStore.removeOrder.fails(new OrderStoreError('Oj vej', {code: '001'}))

    await orderList.removeOrder('1')

    assert.deepEqual(presentation.get(), renderedPresentation)
  })

  test('show notification, when data store operation failed', async () => {
    const {orderList, orderStore, notifier} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    notifier.confirm.returns(true)

    orderStore.removeOrder.fails(new OrderStoreError('Oj vej', {code: '001'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vej'}])

    orderStore.removeOrder.fails(new OrderStoreError('Oj vavoj', {code: '100'}))
    await orderList.removeOrder('1')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vavoj'}])
  })

  test('reject removing order, which is not in the list', async () => {
    const {orderList, presentation, notifier, orderStore} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    const renderedPresentation = presentation.get()

    await assertCoreErrorAsync(() => orderList.removeOrder('unknownId'), {
      type: InputError,
      message: 'Order "unknownId" is not in the list',
      code: 'order-not-in-list',
    })
    assert.isFalse(notifier.confirm.called)
    assert.isFalse(orderStore.removeOrder.called)
    assert.deepEqual(presentation.get(), renderedPresentation)
  })

  test('reject removing order, which is being removed', async () => {
    const {orderList, notifier, orderStore} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    notifier.confirm.defer()
    orderStore.removeOrder.defer()
    const removing = orderList.removeOrder('1')
    await notifier.confirm.resolve(0, true)

    await assertCoreErrorAsync(() => orderList.removeOrder('1'), {
      type: InputError,
      message: 'Order "1" is being updated',
      code: 'order-is-updating',
    })
    assert.equal(orderStore.removeOrder.callCount, 1)
    await orderStore.removeOrder.resolve(0)
    await removing
  })

  suite('when order list is rendered again during removal', () => {
    const setupRerendered = () => setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})

    test('do not remove order, which is no longer listed after confirmation', async () => {
      const {orderList, presentation, orderStore, notifier} = await setupRerendered()
      notifier.confirm.defer()

      const removing = orderList.removeOrder('1')
      await orderList.render()
      const rerendered = presentation.get()
      await notifier.confirm.resolve(0, true)
      await removing

      assert.isFalse(orderStore.removeOrder.called)
      assert.isFalse(notifier.showNotification.called)
      assert.deepEqual(presentation.get(), rerendered)
    })

    test('keep rerendered list, when removal succeeded', async () => {
      const {orderList, presentation, orderStore, notifier} = await setupRerendered()
      notifier.confirm.defer()
      orderStore.removeOrder.defer()

      const removing = orderList.removeOrder('1')
      await notifier.confirm.resolve(0, true)
      await orderList.render()
      const rerendered = presentation.get()
      await orderStore.removeOrder.resolve(0)
      await removing

      assert.deepEqual(orderStore.removeOrder.theOnlyCall, ['1'])
      assert.isFalse(notifier.showNotification.called)
      assert.deepEqual(presentation.get(), rerendered)
    })

    test('keep rerendered list and show notification, when removal failed', async () => {
      const {orderList, presentation, orderStore, notifier} = await setupRerendered()
      notifier.confirm.defer()
      orderStore.removeOrder.defer()

      const removing = orderList.removeOrder('1')
      await notifier.confirm.resolve(0, true)
      await orderList.render()
      const rerendered = presentation.get()
      await orderStore.removeOrder.reject(0, new OrderStoreError('Oj vej', {code: '001'}))
      await removing

      assert.deepEqual(notifier.showNotification.theOnlyCall, [{type: 'error', message: 'Oj vej'}])
      assert.deepEqual(presentation.get(), rerendered)
    })
  })
})
