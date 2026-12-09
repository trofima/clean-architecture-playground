import {assert} from 'chai'
import {InputError} from '../../errors/input-error.js'
import {setupOrder} from '../test-fixtures.js'
import {OrderPresentation} from '../order-presentation.js'
import {OrderRecordStub, UserRecordStub} from '../../dependencies/data-store/test-fixtures.js'

suite('Save order', () => {
  test('present loader', async () => {
    const {order, presentation} = setupOrder({
      presentation: OrderPresentation.make({data: OrderRecordStub.make({id: '1'})}),
    })

    await order.save()
    assert.equal(presentation.get().loading, true)
  })

  ;[
    {id: '1', userId: 'userId'},
    {id: '2', userId: 'anotherUserId'},
  ].forEach(({id, userId}) => {
    test('save order to data store', async () => {
      const orderData = OrderPresentation.makeData({id, user: UserRecordStub.make({id: userId})})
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
        presentation: OrderPresentation.make({data: OrderRecordStub.make({id: '1'})}),
      })
      dataStore.set.fails(new Error(message))

      await order.save()

      assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message}])
      assert.equal(presentation.get().loading, false)
    })
  })

  test('close order form after successful saving', async () => {
    const {order, navigator} = setupOrder({
      presentation: OrderPresentation.make({data: OrderRecordStub.make({id: '1'})}),
    })

    await order.save()

    assert.deepEqual(navigator.close.called, true)
  })

  test('reject saving, when order has field errors', async () => {
    const {order, presentation, dataStore, navigator} = setupOrder({
      presentation: OrderPresentation.make({data: OrderRecordStub.make({id: '1'})}),
    })
    order.changeField('paymentStatus', 'refunded')
    const presentationWithErrors = presentation.get()

    const error = await order.save().catch((error) => error)

    assert.instanceOf(error, InputError)
    assert.equal(error.message, 'Order with field errors cannot be saved')
    assert.equal(error.code, 'order-has-field-errors')
    assert.isFalse(dataStore.set.called)
    assert.isFalse(navigator.close.called)
    assert.deepEqual(presentation.get(), presentationWithErrors)
  })

  test('save, when field errors are fixed', async () => {
    const {order, dataStore} = setupOrder({
      presentation: OrderPresentation.make({data: OrderRecordStub.make({id: '1'})}),
    })
    order.changeField('paymentStatus', 'refunded')
    order.changeField('paymentStatus', 'paid')

    await order.save()

    assert.isTrue(dataStore.set.called)
  })
})
