import {assert} from 'chai'
import {setupOrder} from '../../dependencies/test-utilities.js'
import {OrderPresentation} from '../entities/order-presentation.js'
import {Order} from '../entities/order.js'
import {User} from '../../user/entities/user.js'

suite('Save order', () => {
  test('present loader', async () => {
    const {order, presentation} = setupOrder({
      presentation: OrderPresentation.make({data: Order.make({id: '1'})}),
    })

    await order.save()
    assert.equal(presentation.get().loading, true)
  })

  ;[
    {id: '1', userId: 'userId'},
    {id: '2', userId: 'anotherUserId'},
  ].forEach(({id, userId}) => {
    test('save order to data store', async () => {
      const orderData = OrderPresentation.makeData({id, user: User.make({id: userId})})
      const {order, dataStore} = setupOrder({
        presentation: OrderPresentation.make({data: orderData}),
      })

      await order.save()

      assert.deepEqual(dataStore.set.lastCall, ['order', {...orderData, user: userId}])
    })
  })

  ;['Oj vej', 'Oj vavoj'].forEach((message) => {
    test('show error notification, when saving failed', async () => {
      const {order, presentation, dataStore, notifier} = setupOrder({
        presentation: OrderPresentation.make({data: Order.make({id: '1'})}),
      })
      dataStore.set.fails(new Error(message))

      await order.save()

      assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message}])
      assert.equal(presentation.get().loading, false)
    })
  })

  test('close order form after successful saving', async () => {
    const {order, navigator} = setupOrder({
      presentation: OrderPresentation.make({data: Order.make({id: '1'})}),
    })

    await order.save()

    assert.deepEqual(navigator.close.called, true)
  })
})
