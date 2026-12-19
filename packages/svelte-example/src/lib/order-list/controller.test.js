import {assert, suite, test, vi} from 'vitest'
import {makeOrderListController} from './controller.js'

suite('order list controller', () => {
  test('render the list once, when initialized', () => {
    const {orderList, controller} = setUp()

    controller.initialize()

    assert.equal(orderList.renderOnce.mock.calls.length, 1)
  })

  test('refresh the list', () => {
    const {orderList, controller} = setUp()

    controller.refresh()

    assert.deepEqual(orderList.update.mock.calls, [[{refresh: true}]])
  })

  test('load the next page of the list', () => {
    const {orderList, controller} = setUp()

    controller.loadMore()

    assert.deepEqual(orderList.update.mock.calls, [[]])
  })

  test('open the order of the clicked row', () => {
    const {orderList, controller} = setUp()

    controller.open(makeEvent({orderId: '2'}))

    assert.deepEqual(orderList.openOrder.mock.calls, [['2']])
  })

  test('open the order of the row on Enter or Space, without the default action', () => {
    const {orderList, controller} = setUp()
    const enter = makeEvent({orderId: '1', key: 'Enter'})
    const space = makeEvent({orderId: '2', key: ' '})

    controller.openByKey(enter)
    controller.openByKey(space)

    assert.deepEqual(orderList.openOrder.mock.calls, [['1'], ['2']])
    assert.isTrue(enter.defaultPrevented)
    assert.isTrue(space.defaultPrevented)
  })

  test('ignore other keys, and keys pressed on controls nested in the row', () => {
    const {orderList, controller} = setUp()
    const otherKey = makeEvent({orderId: '1', key: 'a'})
    const nested = makeEvent({orderId: '1', key: 'Enter', nested: true})

    controller.openByKey(otherKey)
    controller.openByKey(nested)

    assert.deepEqual(orderList.openOrder.mock.calls, [])
    assert.isFalse(otherKey.defaultPrevented)
    assert.isFalse(nested.defaultPrevented)
  })

  test('remove the order of the clicked button, without the click reaching its row', () => {
    const {orderList, controller} = setUp()
    const click = makeEvent({orderId: '1'})

    controller.remove(click)

    assert.deepEqual(orderList.removeOrder.mock.calls, [['1']])
    assert.isTrue(click.propagationStopped)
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
