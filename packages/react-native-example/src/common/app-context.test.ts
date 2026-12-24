import {expect, it, vi} from 'vitest'
import {makeAppOrderList} from './app-context'

it('shares the initial list request across screen mounts and disposes it only with the app', async () => {
  const facade = {
    presentation: {get: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn()},
    render: vi.fn(async () => {}),
    dispose: vi.fn(),
    update: vi.fn(),
    openOrder: vi.fn(),
    removeOrder: vi.fn(),
  }
  const {orderList, disposeAppOrderList} = makeAppOrderList({makeOrder: vi.fn(), makeOrderList: () => facade})
  const first = orderList.renderOnce()
  orderList.dispose()
  expect(orderList.renderOnce()).toBe(first)
  await first
  expect(facade.render).toHaveBeenCalledExactlyOnceWith({pageSize: 10})
  expect(facade.dispose).not.toHaveBeenCalled()
  disposeAppOrderList()
  expect(facade.dispose).toHaveBeenCalledOnce()
})
