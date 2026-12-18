import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {NavigatorError} from '../../dependencies/navigator/navigator.js'
import {setupLoadedOrder} from '../test-fixtures.js'

// Closing is confirmed by Confirm close (see its tests): here only what closing adds to it
suite('Close order', () => {
  test('close order form', async () => {
    const {order, navigator} = await setupLoadedOrder()

    await order.close()

    assert.isTrue(navigator.close.called)
  })

  test('do not close, when closing is not confirmed', async () => {
    const {order, notifier, navigator} = await setupLoadedOrder({order: OrderRecordStub.make({paymentStatus: 'unpaid'})})
    order.changeField('paymentStatus', 'paid')
    notifier.confirm.returns(false)

    await order.close()

    assert.isFalse(navigator.close.called)
  })

  ;['Oj vej', 'Oj vavoj'].forEach((message) => {
    test('show error notification, when closing failed', async () => {
      const {order, navigator, notifier} = await setupLoadedOrder()
      navigator.close.fails(new NavigatorError(message, {code: '001'}))

      await order.close()

      assert.deepEqual(notifier.showNotification.lastCall, [{type: 'error', message}])
    })
  })
})
