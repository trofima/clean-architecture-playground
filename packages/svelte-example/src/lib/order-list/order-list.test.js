import {expect, suite, test, vi} from 'vitest'
import {makeAppOrderList} from './order-list.js'

suite('app order list', () => {
  test('render the list on the first call only', async () => {
    const {orderList, appOrderList} = setUp()

    const first = appOrderList.renderOnce()
    const second = appOrderList.renderOnce()
    await first

    expect(orderList.render).toHaveBeenCalledExactlyOnceWith()
    expect(second).toBe(first)
  })

  test('keep the use cases and the presentation of the list', () => {
    const {orderList, appOrderList} = setUp()

    expect(appOrderList.presentation).toBe(orderList.presentation)
    expect(appOrderList.update).toBe(orderList.update)
    expect(appOrderList.dispose).toBe(orderList.dispose)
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
