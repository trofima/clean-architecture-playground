import {assert} from 'chai'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('remove order', () => {

  test('remove the order from store and present it removed', async () => {
    const {backend, orderStore, presenter} = setupBackend()
    orderStore.removeOrder.for('1').returns(true)

    await backend.removeOrder('1')

    assert.deepEqual(orderStore.removeOrder.lastCall, ['1'])
    assertPresented(presenter, 'presentOrderRemoved', '1')
  })

  test('present unknown order', async () => {
    const {backend, orderStore, presenter} = setupBackend()
    orderStore.removeOrder.returns(false)

    await backend.removeOrder('1')

    assertPresented(presenter, 'presentOrderNotFound', '1')
  })
})
