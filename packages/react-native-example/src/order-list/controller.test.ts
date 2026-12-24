import {expect, it, vi} from 'vitest'
import {makeOrderListController} from './controller'

const setup = () => {
  const list = {renderOnce: vi.fn(), update: vi.fn(), openOrder: vi.fn(), removeOrder: vi.fn()}
  return {list, controller: makeOrderListController(list)}
}

it('initializes the shared list with renderOnce', async () => {
  const {list, controller} = setup()
  await controller.initialize()
  expect(list.renderOnce).toHaveBeenCalledOnce()
})

it('requests the next page without passing refresh options', async () => {
  const {list, controller} = setup()
  await controller.loadMore()
  expect(list.update).toHaveBeenCalledExactlyOnceWith()
})

it('requests a refresh of the loaded orders', async () => {
  const {list, controller} = setup()
  await controller.refresh()
  expect(list.update).toHaveBeenCalledExactlyOnceWith({refresh: true})
})

it('opens and removes the selected orders by ID', async () => {
  const {list, controller} = setup()
  await controller.open('7')
  await controller.remove('5')
  expect(list.openOrder).toHaveBeenCalledExactlyOnceWith('7')
  expect(list.removeOrder).toHaveBeenCalledExactlyOnceWith('5')
})
