import {describe, expect, it, vi} from 'vitest'
import {makeOrderController} from './controller'

const setup = () => {
  const order = {render: vi.fn(), changeField: vi.fn(), close: vi.fn(), confirmClose: vi.fn(), save: vi.fn()}
  return {order, controller: makeOrderController(order, '7')}
}

describe('order controller', () => {
  it('loads the requested order and asks the facade to close it on Back', async () => {
    const {order, controller} = setup()
    await controller.initialize()
    expect(order.render).toHaveBeenCalledExactlyOnceWith('7')
    await controller.close()
    expect(order.close).toHaveBeenCalledOnce()
  })

  it('forwards field changes including a blank address and ignores a cleared status selection', () => {
    const {order, controller} = setup()
    controller.change('paymentStatus', 'paid')
    controller.change('fulfillmentStatus', 'fulfilled')
    controller.change('shippingAddress', '')
    controller.change('paymentStatus', null)

    expect(order.changeField.mock.calls).toEqual([
      ['paymentStatus', 'paid'],
      ['fulfillmentStatus', 'fulfilled'],
      ['shippingAddress', ''],
    ])
  })

  it('prevents a native form submission and asks the facade to save', async () => {
    const {order, controller} = setup()
    const preventDefault = vi.fn()
    await controller.save({preventDefault})
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(order.save).toHaveBeenCalledOnce()
  })
})
