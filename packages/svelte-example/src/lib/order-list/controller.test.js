import {expect, suite, test, vi} from 'vitest'
import {makeOrderListController} from './controller.js'

suite('order list controller', () => {
  test('render the list once, when initialized', () => {
    const {orderList, controller} = setUp()

    controller.initialize()

    expect(orderList.renderOnce).toHaveBeenCalledOnce()
  })

  test('refresh the list', () => {
    const {orderList, controller} = setUp()

    controller.refresh()

    expect(orderList.update).toHaveBeenCalledExactlyOnceWith({refresh: true})
  })

  test('load the next page of the list', () => {
    const {orderList, controller} = setUp()

    controller.loadMore()

    expect(orderList.update).toHaveBeenCalledExactlyOnceWith()
  })

  test('open the order of the clicked row', () => {
    const {orderList, controller} = setUp()

    controller.open(makeEvent({orderId: '2'}))

    expect(orderList.openOrder).toHaveBeenCalledExactlyOnceWith('2')
  })

  test('open the order of the row on Enter or Space, without the default action', () => {
    const {orderList, controller} = setUp()
    const enter = makeEvent({orderId: '1', key: 'Enter'})
    const space = makeEvent({orderId: '2', key: ' '})

    controller.openByKey(enter)
    controller.openByKey(space)

    expect(orderList.openOrder.mock.calls).toEqual([['1'], ['2']])
    expect(enter.defaultPrevented).toBe(true)
    expect(space.defaultPrevented).toBe(true)
  })

  test('ignore other keys, and keys pressed on controls nested in the row', () => {
    const {orderList, controller} = setUp()
    const otherKey = makeEvent({orderId: '1', key: 'a'})
    const nested = makeEvent({orderId: '1', key: 'Enter', nested: true})

    controller.openByKey(otherKey)
    controller.openByKey(nested)

    expect(orderList.openOrder).not.toHaveBeenCalled()
    expect(otherKey.defaultPrevented).toBe(false)
    expect(nested.defaultPrevented).toBe(false)
  })

  test('remove the order of the clicked button, without the click reaching its row', () => {
    const {orderList, controller} = setUp()
    const click = makeEvent({orderId: '1'})

    controller.remove(click)

    expect(orderList.removeOrder).toHaveBeenCalledExactlyOnceWith('1')
    expect(click.propagationStopped).toBe(true)
  })
})

const setUp = () => {
  const orderList = {
    renderOnce: vi.fn(async () => {}),
    update: vi.fn(async () => {}),
    openOrder: vi.fn(async () => {}),
    removeOrder: vi.fn(async () => {}),
  }
  return {orderList, controller: makeOrderListController(orderList)}
}

// Like a DOM event dispatched to the element a handler is attached to, or to a control nested in it
const makeEvent = ({orderId, key, nested = false}) => {
  const currentTarget = {dataset: {orderId}}
  return {
    key,
    currentTarget,
    target: nested ? {} : currentTarget,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault() {
      this.defaultPrevented = true
    },
    stopPropagation() {
      this.propagationStopped = true
    },
  }
}
