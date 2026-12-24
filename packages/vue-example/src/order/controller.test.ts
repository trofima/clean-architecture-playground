import {expect, it, vi} from 'vitest'
import {makeOrderController} from './controller'

const setup = () => {
  const order = {render: vi.fn(), changeField: vi.fn(), close: vi.fn(), confirmClose: vi.fn(), save: vi.fn()}
  return {order, controller: makeOrderController(order, '7')}
}

it('loads the selected order and forwards both status changes before saving', async () => {
  const {order, controller} = setup()
  await controller.initialize()
  controller.change('paymentStatus', 'paid')
  controller.change('fulfillmentStatus', 'fulfilled')
  await controller.save()

  expect(order.render).toHaveBeenCalledExactlyOnceWith('7')
  expect(order.changeField.mock.calls).toEqual([['paymentStatus', 'paid'], ['fulfillmentStatus', 'fulfilled']])
  expect(order.save).toHaveBeenCalledOnce()
})

it('forwards a cleared shipping address as an empty string', () => {
  const {order, controller} = setup()
  controller.change('shippingAddress', 'Kyiv')
  controller.change('shippingAddress', undefined)
  expect(order.changeField.mock.calls).toEqual([['shippingAddress', 'Kyiv'], ['shippingAddress', '']])
})

it('requests a close on Back and returns the facade decision for route changes', async () => {
  const {order, controller} = setup()
  order.confirmClose.mockResolvedValue(false)
  await controller.close()
  expect(order.close).toHaveBeenCalledOnce()
  await expect(controller.confirmClose()).resolves.toBe(false)
})
