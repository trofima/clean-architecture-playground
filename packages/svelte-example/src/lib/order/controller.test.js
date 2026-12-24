import {expect, suite, test, vi} from 'vitest'
import {makeOrderController} from './controller.js'

suite('order controller', () => {
  test('render the order of the given id, when initialized', () => {
    const {order, controller} = setUp('7')

    controller.initialize()

    expect(order.render).toHaveBeenCalledExactlyOnceWith('7')
  })

  test('change a field of the order', () => {
    const {order, controller} = setUp()

    controller.change('shippingAddress', 'Svelte Street, 5')

    expect(order.changeField).toHaveBeenCalledExactlyOnceWith('shippingAddress', 'Svelte Street, 5')
  })

  test('save the order when its form is submitted, instead of posting it', () => {
    const {order, controller} = setUp()
    const event = new Event('submit', {cancelable: true})

    controller.submit(event)

    expect(order.save).toHaveBeenCalledExactlyOnceWith()
    expect(event.defaultPrevented).toBe(true)
  })

  test('close the order', () => {
    const {order, controller} = setUp()

    controller.close()

    expect(order.close).toHaveBeenCalledExactlyOnceWith()
  })

  test('confirm leaving the order, answering whether it may be left', async () => {
    const {order, controller} = setUp()
    order.confirmClose.mockResolvedValueOnce(false)

    expect(await controller.confirmLeaving()).toBe(false)
  })
})

const setUp = (id = '1') => {
  const order = {
    render: vi.fn(async () => {}),
    changeField: vi.fn(),
    save: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    confirmClose: vi.fn(async () => true),
  }
  return {order, controller: makeOrderController(order, id)}
}
