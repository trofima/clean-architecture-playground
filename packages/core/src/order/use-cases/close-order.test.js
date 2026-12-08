import {assert} from 'chai'
import {setupOrder} from '../../dependencies/test-utilities.js'
import {OrderPresentation} from '../entities/order-presentation.js'

suite('Close order', () => {
  test('close order form', async () => {
    const {order, navigator} = setupOrder({
      presentation: OrderPresentation.make({data: {}}),
    })

    await order.close()

    assert.deepEqual(navigator.close.called, true)
  })

  test('do not close, when has changes and closing is not confirmed', async () => {
    const {order, notifier, navigator} = setupOrder({
      presentation: OrderPresentation.make({
        originalData: {paymentStatus: 'unpaid'},
        data: {paymentStatus: 'paid'},
      }),
    })
    notifier.confirm
      .for('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
      .returns(false)

    await order.close()

    assert.deepEqual(navigator.close.called, false)
  })

  test('close, when has changes and closing is confirmed', async () => {
    const {order, notifier, navigator} = setupOrder({
      presentation: OrderPresentation.make({
        originalData: {paymentStatus: 'unpaid'},
        data: {paymentStatus: 'paid'},
      }),
    })
    notifier.confirm
      .for('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
      .returns(true)

    await order.close()

    assert.deepEqual(navigator.close.called, true)
  })
})
