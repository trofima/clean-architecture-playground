import {assert} from 'chai'
import {makeOrderListController} from './controller.js'

suite('order list controller', () => {
  test('render the list on initialize', () => {
    const orderList = makeOrderListStub()

    makeOrderListController(orderList).initialize()

    assert.deepEqual(orderList.calls, [['render']])
  })

  test('refresh the list', () => {
    const orderList = makeOrderListStub()

    makeOrderListController(orderList).refresh()

    assert.deepEqual(orderList.calls, [['update', {refresh: true}]])
  })

  test('load more orders', () => {
    const orderList = makeOrderListStub()

    makeOrderListController(orderList).loadMore()

    assert.deepEqual(orderList.calls, [['update']])
  })

  test('open the order of the clicked element', () => {
    const orderList = makeOrderListStub()

    makeOrderListController(orderList).open(makeEvent({orderId: '2'}))

    assert.deepEqual(orderList.calls, [['openOrder', '2']])
  })

  test('open the order of the element on Enter or Space, preventing the default action', () => {
    const orderList = makeOrderListStub()
    const controller = makeOrderListController(orderList)
    const enter = makeEvent({orderId: '1', key: 'Enter'})
    const space = makeEvent({orderId: '2', key: ' '})

    controller.openByKey(enter)
    controller.openByKey(space)

    assert.deepEqual(orderList.calls, [['openOrder', '1'], ['openOrder', '2']])
    assert.isTrue(enter.defaultPrevented)
    assert.isTrue(space.defaultPrevented)
  })

  test('ignore other keys and keys pressed on controls nested in the element', () => {
    const orderList = makeOrderListStub()
    const controller = makeOrderListController(orderList)
    const otherKey = makeEvent({orderId: '1', key: 'a'})
    const nested = makeEvent({orderId: '1', key: 'Enter', nested: true})

    controller.openByKey(otherKey)
    controller.openByKey(nested)

    assert.deepEqual(orderList.calls, [])
    assert.isFalse(otherKey.defaultPrevented)
    assert.isFalse(nested.defaultPrevented)
  })

  test('remove the order of the clicked element, stopping the click from reaching its row', () => {
    const orderList = makeOrderListStub()
    const click = makeEvent({orderId: '1'})

    makeOrderListController(orderList).remove(click)

    assert.deepEqual(orderList.calls, [['removeOrder', '1']])
    assert.isTrue(click.propagationStopped)
  })
})

// Records which use cases are run with which arguments
const makeOrderListStub = () => {
  const calls = []
  const record = (name) => (...args) => {
    calls.push([name, ...args])
    return Promise.resolve()
  }

  return {
    calls,
    render: record('render'),
    update: record('update'),
    openOrder: record('openOrder'),
    removeOrder: record('removeOrder'),
  }
}

// Mimics a DOM event dispatched to the element a handler is bound to (or to a control nested in it)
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
