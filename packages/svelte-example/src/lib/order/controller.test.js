import {assert, suite, test, vi} from 'vitest'
import {makeOrderController} from './controller.js'

suite('order controller', () => {
  test('render the order of the given id, when initialized', () => {
    const {order, controller} = setUp('7')

    controller.initialize()

    assert.deepEqual(order.render.mock.calls, [['7']])
  })

  test('change a field of the order', () => {
    const {order, controller} = setUp()

    controller.change('shippingAddress', 'Svelte Street, 5')

    assert.deepEqual(order.changeField.mock.calls, [['shippingAddress', 'Svelte Street, 5']])
  })

  test('save the order when its form is submitted, instead of posting it', () => {
    const {order, controller} = setUp()
    const event = new Event('submit', {cancelable: true})

    controller.submit(event)

    assert.deepEqual(order.save.mock.calls, [[]])
    assert.isTrue(event.defaultPrevented)
  })

  test('close the order', () => {
    const {order, controller} = setUp()

    controller.close()

    assert.deepEqual(order.close.mock.calls, [[]])
  })

  test('confirm leaving the order, answering whether it may be left', async () => {
    const {order, controller} = setUp()
    order.confirmClose.mockResolvedValueOnce(false)

    assert.isFalse(await controller.confirmLeaving())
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
