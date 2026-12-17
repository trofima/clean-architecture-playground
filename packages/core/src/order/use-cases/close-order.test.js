import {assert} from 'chai'
import {setupLoadedOrder} from '../test-fixtures.js'
import {OrderRecordStub} from '../../dependencies/order-store/test-fixtures.js'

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
})
