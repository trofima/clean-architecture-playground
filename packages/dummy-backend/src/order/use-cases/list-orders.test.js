import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('list orders', () => {

  test('present the page from store', async () => {
    const {backend, orderStore, presenter} = setupBackend()
    const page = {list: OrderRecordStub.makeWithIds('1', '2'), total: 10}
    orderStore.listOrders.returns(page)

    await backend.listOrders({offset: 2, limit: 2, unknown: 'field'})

    assertPresented(presenter, 'presentOrderPage', page)
    assert.deepEqual(orderStore.listOrders.lastCall, [{offset: 2, limit: 2}])
  })

  test('present invalid page query', async () => {
    const {backend, orderStore, presenter} = setupBackend()

    await backend.listOrders({offset: -1, limit: 2})

    assertPresented(presenter, 'presentInvalidPageQuery', {maxLimit: 100})
    assert.isFalse(orderStore.listOrders.called)
  })
})
