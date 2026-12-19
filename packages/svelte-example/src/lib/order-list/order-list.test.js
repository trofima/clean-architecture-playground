import {assert, suite, test, vi} from 'vitest'
import {makeAppOrderList} from './order-list.js'

suite('app order list', () => {
  test('render the list on the first call only', async () => {
    const {orderList, appOrderList} = setUp()

    const first = appOrderList.renderOnce()
    const second = appOrderList.renderOnce()
    await first

    assert.deepEqual(orderList.render.mock.calls, [[]])
    assert.strictEqual(second, first)
  })

  test('keep the use cases and the presentation of the list', () => {
    const {orderList, appOrderList} = setUp()

    assert.strictEqual(appOrderList.presentation, orderList.presentation)
    assert.strictEqual(appOrderList.update, orderList.update)
    assert.strictEqual(appOrderList.dispose, orderList.dispose)
  })
})

const setUp = () => {
  const orderList = {
    presentation: {},
    render: vi.fn(async () => {}),
    update: vi.fn(async () => {}),
    dispose: vi.fn(),
  }
  return {orderList, appOrderList: makeAppOrderList({makeOrderList: () => orderList})}
}
