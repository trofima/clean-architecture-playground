import {expect, it, vi} from 'vitest'
import {makeOrderController} from './controller'

it('loads the selected order and forwards status and address edits before saving', async () => {
  const {order, controller} = setup()

  await controller.initialize()
  controller.change('paymentStatus', 'paid')
  controller.change('fulfillmentStatus', 'fulfilled')
  controller.change('shippingAddress', '')
  await controller.save()

  expect(order.render).toHaveBeenCalledExactlyOnceWith('7')
  expect(order.changeField.mock.calls).toEqual([
    ['paymentStatus', 'paid'],
    ['fulfillmentStatus', 'fulfilled'],
    ['shippingAddress', ''],
  ])
  expect(order.save).toHaveBeenCalledOnce()
})

it('asks the facade to close on Back and returns its decision on external navigation', async () => {
  const {order, controller} = setup()
  order.confirmClose.mockResolvedValue(false)

  await controller.close()
  expect(order.close).toHaveBeenCalledOnce()
  await expect(controller.confirmClose()).resolves.toBe(false)
})

const setup = () => {
  const order = {render: vi.fn(), changeField: vi.fn(), close: vi.fn(), confirmClose: vi.fn(), save: vi.fn()}
  return {order, controller: makeOrderController(order, '7')}
}
