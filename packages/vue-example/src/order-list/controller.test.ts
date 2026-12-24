// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest'
import {makeOrderListController} from './controller'

const id = '5'

const setup = () => {
  const orders = {
    render: vi.fn(),
    update: vi.fn(),
    openOrder: vi.fn(),
    removeOrder: vi.fn(),
  }
  return {orders, controller: makeOrderListController(orders)}
}

describe('OrderListController', () => {
  it('initializes the list', () => {
    const {controller, orders} = setup()
    controller.initialize()
    expect(orders.render).toHaveBeenCalledWith({pageSize: 10})
  })

  it('requests a refresh', () => {
    const {controller, orders} = setup()
    controller.refresh()
    expect(orders.update).toHaveBeenCalledWith({refresh: true})
  })

  it('loads more without refreshing', () => {
    const {controller, orders} = setup()
    controller.loadMore()
    expect(orders.update).toHaveBeenCalledWith()
  })

  it('opens the selected order', () => {
    const {controller, orders} = setup()
    controller.open(id)
    expect(orders.openOrder).toHaveBeenCalledWith(id)
  })

  it.each(['Enter', ' '])('opens the order on %j and prevents the default action', key => {
    const {controller, orders} = setup()
    const event = new KeyboardEvent('keydown', {key, cancelable: true})
    controller.handleKeyDown(id, event)
    expect(event.defaultPrevented).toBe(true)
    expect(orders.openOrder).toHaveBeenCalledWith(id)
  })

  it('ignores other keys', () => {
    const {controller, orders} = setup()
    const event = new KeyboardEvent('keydown', {key: 'a', cancelable: true})
    controller.handleKeyDown(id, event)
    expect(event.defaultPrevented).toBe(false)
    expect(orders.openOrder).not.toHaveBeenCalled()
  })

  it('ignores Enter from the nested delete button', () => {
    const {controller, orders} = setup()
    const row = document.createElement('tr')
    const button = document.createElement('button')
    row.append(button)
    row.addEventListener('keydown', event => controller.handleKeyDown(id, event))
    button.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
    expect(orders.openOrder).not.toHaveBeenCalled()
  })

  it('removes the order and stops the click reaching the row', () => {
    const {controller, orders} = setup()
    const event = new MouseEvent('click')
    const stopPropagation = vi.spyOn(event, 'stopPropagation')
    controller.remove(id, event)
    expect(stopPropagation).toHaveBeenCalledOnce()
    expect(orders.removeOrder).toHaveBeenCalledWith(id)
  })
})
