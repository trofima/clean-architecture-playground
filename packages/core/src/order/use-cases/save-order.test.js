import {assert} from 'chai'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../../errors/input-error.js'
import {NavigatorError} from '../../dependencies/navigator/navigator.js'
import {setupLoadedOrder, setupOrder} from '../test-fixtures.js'

suite('Save order', () => {
  const setupChangedOrder = async ({order: orderRecord = OrderRecordStub.make({paymentStatus: 'unpaid'}), user} = {}) => {
    const setup = await setupLoadedOrder({order: orderRecord, user})
    setup.order.changeField('paymentStatus', orderRecord.paymentStatus === 'paid' ? 'unpaid' : 'paid')
    return setup
  }

  test('present saving order', async () => {
    const {order, presentation, orderStore} = await setupChangedOrder()
    orderStore.saveOrder.defer()

    const saving = order.save()

    assert.deepInclude(presentation.get(), {status: 'saving', canSave: false})
    await orderStore.saveOrder.resolve(0, orderStore.saveOrder.lastCall[0])
    await saving
  })

  ;[
    {id: '1', userId: 'userId'},
    {id: '2', userId: 'anotherUserId'},
  ].forEach(({id, userId}) => {
    test('save order to data store', async () => {
      const orderRecord = OrderRecordStub.make({id, user: userId, paymentStatus: 'unpaid'})
      const {order, orderStore} = await setupChangedOrder({order: orderRecord, user: UserRecordStub.make({id: userId})})

      await order.save()

      assert.deepEqual(orderStore.saveOrder.lastCall, [{...orderRecord, paymentStatus: 'paid'}])
    })
  })

  test('save changed fields to data store', async () => {
    const orderRecord = OrderRecordStub.make({paymentStatus: 'unpaid', shippingAddress: 'old address'})
    const {order, orderStore} = await setupLoadedOrder({order: orderRecord})
    order.changeField('paymentStatus', 'paid')
    order.changeField('shippingAddress', 'new address')

    await order.save()

    assert.deepEqual(orderStore.saveOrder.lastCall, [
      {...orderRecord, paymentStatus: 'paid', shippingAddress: 'new address'},
    ])
  })

  ;['2024-02-02T00:00:00.000Z', '2025-03-03T00:00:00.000Z'].forEach((updatedDate) => {
    test('present updated date of saved order', async () => {
      const {order, presentation, orderStore} = await setupChangedOrder()
      orderStore.saveOrder.returns(OrderRecordStub.make({paymentStatus: 'paid', updatedDate}))

      await order.save()

      assert.equal(presentation.get().order.updatedDate, updatedDate)
    })
  })

  test('present updated date of saved order kept open, when closing it failed', async () => {
    const {order, presentation, orderStore, navigator} = await setupChangedOrder()
    orderStore.saveOrder.returns(OrderRecordStub.make({paymentStatus: 'paid', updatedDate: '2024-02-02T00:00:00.000Z'}))
    navigator.close.fails(new NavigatorError('Oj vej', {code: '001'}))

    await order.save()

    assert.deepInclude(presentation.get(), {status: 'editing', canSave: false, closeNeedsConfirmation: false})
    assert.equal(presentation.get().order.updatedDate, '2024-02-02T00:00:00.000Z')
  })

  ;[
    {saved: OrderRecordStub.makeCorrupted({updatedDate: 'yesterday'}), message: 'Invalid order record: has invalid fields: updatedDate'},
    {saved: OrderRecordStub.makeCorrupted({sum: -1}), message: 'Invalid order record: has invalid fields: sum'},
  ].forEach(({saved, message}) => {
    test('show error notification and keep order unsaved, when data store answers with invalid order', async () => {
      const {order, presentation, orderStore, navigator, notifier} = await setupChangedOrder()
      orderStore.saveOrder.returns(saved)

      await order.save()

      assert.deepEqual(notifier.notify.lastCall, [{type: 'error', message}])
      assert.deepInclude(presentation.get(), {status: 'editing', canSave: true, closeNeedsConfirmation: true})
      assert.isFalse(navigator.close.called)
    })
  })

  ;['Oj vej', 'Oj vavoj'].forEach((message) => {
    test('show error notification, when saving failed', async () => {
      const {order, presentation, orderStore, notifier} = await setupChangedOrder()
      orderStore.saveOrder.fails(new Error(message))

      await order.save()

      assert.deepEqual(notifier.notify.lastCall, [{type: 'error', message}])
      assert.deepInclude(presentation.get(), {status: 'editing', canSave: true})
    })
  })

  test('close order form after successful saving', async () => {
    const {order, navigator} = await setupChangedOrder()

    await order.save()

    assert.deepEqual(navigator.close.called, true)
  })

  ;['Oj vej', 'Oj vavoj'].forEach((message) => {
    test('show error notification and keep saved order open, when closing it failed', async () => {
      const {order, presentation, navigator, notifier, prompter} = await setupChangedOrder()
      navigator.close.fails(new NavigatorError(message, {code: '001'}))

      await order.save()

      assert.deepEqual(notifier.notify.lastCall, [{type: 'error', message}])
      assert.deepInclude(presentation.get(), {status: 'editing', canSave: false})
      assert.isTrue(await order.confirmClose(), 'nothing is left to confirm: the order is saved')
      assert.isFalse(prompter.confirm.called)
    })
  })

  test('leave nothing to confirm when closing saved order', async () => {
    const {order, prompter} = await setupChangedOrder()

    await order.save()

    assert.isTrue(await order.confirmClose())
    assert.isFalse(prompter.confirm.called)
  })

  test('save, but do not close order disposed while saving', async () => {
    const {order, orderStore, navigator} = await setupChangedOrder()
    orderStore.saveOrder.defer()
    const saving = order.save()

    order.dispose()
    await orderStore.saveOrder.resolve(0, orderStore.saveOrder.lastCall[0])
    await saving

    assert.isTrue(orderStore.saveOrder.called)
    assert.isFalse(navigator.close.called)
  })

  test('reject saving, when order has field errors', async () => {
    const {order, presentation, orderStore, navigator} = await setupLoadedOrder()
    order.changeField('paymentStatus', 'refunded')
    const presentationWithErrors = presentation.get()

    const error = await order.save().catch((error) => error)

    assert.instanceOf(error, InputError)
    assert.equal(error.message, 'Order with field errors cannot be saved')
    assert.equal(error.code, 'order-has-field-errors')
    assert.isFalse(orderStore.saveOrder.called)
    assert.isFalse(navigator.close.called)
    assert.deepEqual(presentation.get(), presentationWithErrors)
  })

  test('save, when field errors are fixed', async () => {
    const {order, orderStore} = await setupLoadedOrder()
    order.changeField('paymentStatus', 'refunded')
    order.changeField('paymentStatus', 'paid')

    await order.save()

    assert.isTrue(orderStore.saveOrder.called)
  })

  test('reject saving, when order has no changes', async () => {
    const {order, presentation, orderStore, navigator} = await setupLoadedOrder()
    const unchangedPresentation = presentation.get()

    const error = await order.save().catch((error) => error)

    assert.instanceOf(error, InputError)
    assert.equal(error.message, 'Order without changes cannot be saved')
    assert.equal(error.code, 'order-has-no-changes')
    assert.isFalse(orderStore.saveOrder.called)
    assert.isFalse(navigator.close.called)
    assert.deepEqual(presentation.get(), unchangedPresentation)
  })

  test('reject saving, when changes are reverted', async () => {
    const {order, orderStore} = await setupChangedOrder({order: OrderRecordStub.make({paymentStatus: 'unpaid'})})
    order.changeField('paymentStatus', 'unpaid')

    const error = await order.save().catch((error) => error)

    assert.equal(error.code, 'order-has-no-changes')
    assert.isFalse(orderStore.saveOrder.called)
  })

  test('reject saving, when order is not loaded', async () => {
    const {order, orderStore} = setupOrder()

    const error = await order.save().catch((error) => error)

    assert.instanceOf(error, InputError)
    assert.equal(error.message, 'Order is not editable')
    assert.equal(error.code, 'order-not-editable')
    assert.isFalse(orderStore.saveOrder.called)
  })

  test('reject saving, while order is being saved', async () => {
    const {order, orderStore} = await setupChangedOrder()
    orderStore.saveOrder.defer()
    const saving = order.save()

    const error = await order.save().catch((error) => error)

    assert.instanceOf(error, InputError)
    assert.equal(error.code, 'order-not-editable')
    assert.equal(orderStore.saveOrder.callCount, 1)
    await orderStore.saveOrder.resolve(0, orderStore.saveOrder.lastCall[0])
    await saving
  })
})
