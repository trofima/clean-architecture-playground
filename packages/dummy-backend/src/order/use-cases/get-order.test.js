import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('get order', () => {

  test('present the order from store', async () => {
    const {backend, orderStore, presenter} = setupBackend()
    const order = OrderRecordStub.make({id: '1'})
    orderStore.findOrder.for('1').returns(order)

    await backend.getOrder('1')

    assertPresented(presenter, 'presentOrder', order)
  })

  test('present unknown order', async () => {
    const {backend, presenter} = setupBackend()

    await backend.getOrder('1')

    assertPresented(presenter, 'presentOrderNotFound', '1')
  })
})
