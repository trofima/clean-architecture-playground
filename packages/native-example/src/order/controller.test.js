import {assert} from 'chai'
import {makeOrderController} from './controller.js'

suite('order controller', () => {
  test('render the order of the given id on initialize', () => {
    const order = makeOrderStub()

    makeOrderController(order, '7').initialize()

    assert.deepEqual(order.calls, [['render', '7']])
  })

  test('change the field the input event comes from', () => {
    const order = makeOrderStub()

    makeOrderController(order, '7').change({target: {name: 'shippingAddress', value: 'Lit Street, 1'}})

    assert.deepEqual(order.calls, [['changeField', 'shippingAddress', 'Lit Street, 1']])
  })

  test('save the order instead of posting the form', () => {
    const order = makeOrderStub()
    const event = new Event('submit', {cancelable: true})

    makeOrderController(order, '7').submit(event)

    assert.deepEqual(order.calls, [['save']])
    assert.isTrue(event.defaultPrevented)
  })

  test('close the order', () => {
    const order = makeOrderStub()

    makeOrderController(order, '7').close()

    assert.deepEqual(order.calls, [['close']])
  })

  test('confirm leaving with the order\'s answer', async () => {
    const order = makeOrderStub()

    assert.isFalse(await makeOrderController(order, '7').confirmLeaving())
    assert.deepEqual(order.calls, [['confirmClose']])
  })
})

// Records which use cases are run with which arguments
const makeOrderStub = () => {
  const calls = []
  const record = (name) => (...args) => {
    calls.push([name, ...args])
    return Promise.resolve()
  }

  return {
    calls,
    render: record('render'),
    changeField: record('changeField'),
    save: record('save'),
    close: record('close'),
    confirmClose: (...args) => {
      calls.push(['confirmClose', ...args])
      return Promise.resolve(false)
    },
  }
}
