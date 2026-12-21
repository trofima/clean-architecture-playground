import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../errors/input-error.js'
import {assertCoreErrorAsync, assertCoreError} from '../errors/test-fixtures.js'
import {setupOrderList, setupRenderedOrderList} from './test-fixtures.js'
import {OrderPageStub} from '../dependencies/order-store/test-fixtures.js'

suite('order list facade', () => {
  test('notify presentation subscribers about order list changes', async () => {
    const {orderList, presentation, orderStore} = setupOrderList()
    orderStore.listOrders.returns(OrderPageStub.make({list: OrderRecordStub.makeWithIds('1')}))
    const notifications = []
    presentation.subscribe(({loading, orders}) => notifications.push({loading, ids: orders.map(({id}) => id)}))

    await orderList.render()

    assert.deepEqual(notifications, [
      {loading: undefined, ids: []},
      {loading: 'list', ids: []},
      {loading: undefined, ids: ['1']},
    ])
  })

  test('stop notifying unsubscribed presentation subscriber', async () => {
    const {orderList, presentation} = setupOrderList()
    let count = 0
    const subscriber = () => count++
    presentation.subscribe(subscriber)

    presentation.unsubscribe(subscriber)
    await orderList.render()

    assert.equal(count, 0)
  })

  suite('dispose', () => {
    const disposedError = {type: InputError, message: 'Facade is disposed', code: 'facade-disposed'}

    test('reject use cases after disposal', async () => {
      const {orderList} = setupOrderList()

      orderList.dispose()

      await assertCoreErrorAsync(() => orderList.render(), disposedError)
      await assertCoreErrorAsync(() => orderList.update(), disposedError)
      await assertCoreErrorAsync(() => orderList.openOrder('id'), disposedError)
      await assertCoreErrorAsync(() => orderList.removeOrder('id'), disposedError)
      assertCoreError(() => orderList.presentation.get(), disposedError)
      assertCoreError(() => orderList.presentation.subscribe(() => {}), disposedError)
      assertCoreError(() => orderList.dispose(), disposedError)
    })

    test('allow unsubscribing presentation subscriber after disposal', async () => {
      const {orderList, orderStore, prompter} = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
      let count = 0
      const subscriber = () => count++
      orderList.presentation.subscribe(subscriber)
      prompter.confirm.defer()
      orderStore.removeOrder.defer()
      const removing = orderList.removeOrder('1')
      await prompter.confirm.resolve(0, true)
      orderList.dispose()

      orderList.presentation.unsubscribe(subscriber)
      const countAtUnsubscribe = count
      await orderStore.removeOrder.resolve(0)
      await removing

      assert.equal(count, countAtUnsubscribe)
    })

    test('ignore page, which is loaded after disposal', async () => {
      const {orderList, presentation, orderStore} = setupOrderList()
      const notifications = []
      presentation.subscribe(({loading, orders}) => notifications.push({loading, ids: orders.map(({id}) => id)}))
      orderStore.listOrders.defer()
      const rendering = orderList.render()

      orderList.dispose()
      await orderStore.listOrders.resolve(0, OrderPageStub.make({list: OrderRecordStub.makeWithIds('1')}))
      await rendering

      assert.deepEqual(notifications.at(-1), {loading: 'list', ids: []})
    })

    test('stop showing saved orders after disposal', async () => {
      const listed = OrderRecordStub.make({id: '1', paymentStatus: 'unpaid'})
      const {orderList, presentation, orderManagement, orderStore} = await setupRenderedOrderList({orders: [listed]})
      let count = 0
      presentation.subscribe(() => count++)
      orderStore.getOrder.for('1').returns(listed)
      const order = orderManagement.makeOrder()
      await order.render('1')
      order.changeField('paymentStatus', 'paid')

      orderList.dispose()
      await order.save()

      assert.equal(count, 0)
    })
  })
})
