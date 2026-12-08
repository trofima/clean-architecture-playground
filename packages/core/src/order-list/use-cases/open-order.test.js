import {assert} from 'chai'
import {NavigatorError} from '../../dependencies/index.js'
import {setupOrderList} from '../../dependencies/test-utilities.js'
import {OrderListPresentation} from '../entities/order-list-presentation.js'

suite('open order', () => {
  test('navigate to order', async () => {
    const {orderList, navigator} = setupOrderList({
      presentation: OrderListPresentation.make({list: [
        OrderListPresentation.makeOrder({id: 'id'}),
        OrderListPresentation.makeOrder({id: 'anotherId'}),
      ]}),
    })

    await orderList.openOrder('id')
    assert.deepEqual(navigator.open.lastCall, ['/order?id=id'])

    await orderList.openOrder('anotherId')
    assert.deepEqual(navigator.open.lastCall, ['/order?id=anotherId'])
  })

  test('do not navigate to updating order', async () => {
    const {orderList, navigator} = setupOrderList({
      presentation: OrderListPresentation.make({list: [
        OrderListPresentation.makeOrder({id: 'id', updating: true}),
        OrderListPresentation.makeOrder({id: 'anotherId', updating: true}),
      ]}),
    })

    await orderList.openOrder('id')
    assert.equal(navigator.open.called, false)

    await orderList.openOrder('anotherId')
    assert.equal(navigator.open.called, false)
  })

  test('present error when navigation failed', async () => {
    const {orderList, navigator, notifier} = setupOrderList({
      presentation: OrderListPresentation.make({list: [OrderListPresentation.makeOrder({id: 'id'})]}),
    })

    navigator.open.fails(new NavigatorError('Oj vej', {code: '001'}))
    await orderList.openOrder('id')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vej'}])

    navigator.open.fails(new NavigatorError('Oj vavoj', {code: '002'}))
    await orderList.openOrder('id')
    assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message: 'Oj vavoj'}])
  })
})
