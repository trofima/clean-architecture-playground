import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {setupLoadedOrder, setupOrder} from '../test-fixtures.js'

suite('Confirm close', () => {
  test('allow closing unchanged order without asking', async () => {
    const {order, prompter} = await setupLoadedOrder()

    assert.isTrue(await order.confirmClose())
    assert.isFalse(prompter.confirm.called)
  })

  test('allow closing order that is not loaded without asking', async () => {
    const {order, prompter} = setupOrder()

    assert.isTrue(await order.confirmClose())
    assert.isFalse(prompter.confirm.called)
  })

  test('keep changes, when closing changed order is not confirmed', async () => {
    const {order, presentation, prompter} = await setupChangedOrder()
    prompter.confirm.for(...confirmation).returns(false)
    const changed = presentation.get()

    assert.isFalse(await order.confirmClose())
    assert.deepEqual(presentation.get(), changed)
  })

  test('discard changes, when closing changed order is confirmed', async () => {
    const {order, presentation, prompter, orderRecord} = await setupChangedOrder()
    prompter.confirm.for(...confirmation).returns(true)

    assert.isTrue(await order.confirmClose())
    assert.deepInclude(presentation.get(), {status: 'editing', canSave: false, closeNeedsConfirmation: false, fieldErrors: {}})
    assert.deepInclude(presentation.get().order, {paymentStatus: 'unpaid', shippingAddress: orderRecord.shippingAddress})
  })

  test('do not ask again, once discarding changes is confirmed', async () => {
    const {order, prompter} = await setupChangedOrder()
    prompter.confirm.for(...confirmation).returns(true)
    await order.confirmClose()

    assert.isTrue(await order.confirmClose())
    assert.equal(prompter.confirm.callCount, 1)
  })
})

const confirmation = ['Changes will be lost. Are you sure you want to close this order?', {type: 'warning'}]

const setupChangedOrder = async () => {
  const orderRecord = OrderRecordStub.make({paymentStatus: 'unpaid', shippingAddress: 'address'})
  const setup = await setupLoadedOrder({order: orderRecord})
  setup.order.changeField('paymentStatus', 'paid')
  setup.order.changeField('shippingAddress', '')
  return {...setup, orderRecord}
}
