import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('save order', () => {

  const setupStoredOrder = (order = OrderRecordStub.make({id: '1'})) => {
    const setup = setupBackend()
    setup.orderStore.findOrder.for(order.id).returns(order)
    return {...setup, storedOrder: order}
  }

  test('save the order, updated now, and present it', async () => {
    const {backend, orderStore, clock, storedOrder, presenter} = setupStoredOrder()
    clock.setNow('2024-06-02T08:30:00.000Z')
    const order = {...storedOrder, paymentStatus: 'paid'}

    await backend.saveOrder({id: '1', order})

    const expected = {...order, updatedDate: '2024-06-02T08:30:00.000Z'}
    assert.deepEqual(orderStore.saveOrder.lastCall, [expected])
    assertPresented(presenter, 'presentSavedOrder', expected)
  })

  test('save under the requested id, whatever id the order has', async () => {
    const {backend, orderStore, storedOrder} = setupStoredOrder()

    await backend.saveOrder({id: '1', order: {...storedOrder, id: '2'}})

    assert.equal(orderStore.saveOrder.lastCall[0].id, '1')
  })

  test('drop unknown fields', async () => {
    const {backend, orderStore, storedOrder} = setupStoredOrder()

    await backend.saveOrder({id: '1', order: {...storedOrder, unknown: 'field'}})

    assert.notProperty(orderStore.saveOrder.lastCall[0], 'unknown')
  })

  test('present unknown order', async () => {
    const {backend, orderStore, presenter} = setupBackend()

    await backend.saveOrder({id: '1', order: OrderRecordStub.make({id: '1'})})

    assertPresented(presenter, 'presentOrderNotFound', '1')
    assert.isFalse(orderStore.saveOrder.called)
  })

  test('present order breaking the order record rules', async () => {
    const {backend, orderStore, storedOrder, presenter} = setupStoredOrder()

    await backend.saveOrder({id: '1', order: {...storedOrder, shippingAddress: ' '}})

    assertPresented(presenter, 'presentInvalidOrder', {invalidFields: ['shippingAddress']})
    assert.isFalse(orderStore.saveOrder.called)
  })

  test('present order, which is not an object', async () => {
    const {backend, presenter} = setupStoredOrder()

    await backend.saveOrder({id: '1', order: 'order'})

    assertPresented(presenter, 'presentInvalidOrder', {
      invalidFields: ['createdDate', 'user', 'sum', 'paymentStatus', 'fulfillmentStatus', 'shippingAddress'],
    })
  })
})
