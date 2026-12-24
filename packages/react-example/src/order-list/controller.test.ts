import {describe, expect, it, vi} from 'vitest'
import {makeOrderListController} from './controller'

const setup = () => {
  const list = {renderOnce: vi.fn(), update: vi.fn(), openOrder: vi.fn(), removeOrder: vi.fn()}
  return {list, controller: makeOrderListController(list)}
}

const row = {id: '5', updating: false}

describe('order list controller', () => {
  it('initializes the shared list and distinguishes refresh from loading more', async () => {
    const {list, controller} = setup()

    await controller.initialize()
    await controller.refresh()
    await controller.loadMore()

    expect(list.renderOnce).toHaveBeenCalledOnce()
    expect(list.update.mock.calls).toEqual([[{refresh: true}], []])
  })

  it('opens the clicked order unless removal is in progress', async () => {
    const {list, controller} = setup()

    await controller.open(row)
    await controller.open({...row, updating: true})

    expect(list.openOrder).toHaveBeenCalledExactlyOnceWith('5')
  })

  it.each(['Enter', ' '])('opens the focused row on %j and cancels the default action', async (key) => {
    const {list, controller} = setup()
    const target = document.createElement('tr')
    const preventDefault = vi.fn()

    await controller.openByKey(row, {key, target, currentTarget: target, preventDefault})

    expect(list.openOrder).toHaveBeenCalledExactlyOnceWith('5')
    expect(preventDefault).toHaveBeenCalledOnce()
  })

  it('leaves Enter on Delete and unrelated row keys to the browser', async () => {
    const {list, controller} = setup()
    const currentTarget = document.createElement('tr')
    const button = document.createElement('button')
    const preventDefault = vi.fn()

    await controller.openByKey(row, {key: 'Enter', target: button, currentTarget, preventDefault})
    await controller.openByKey(row, {key: 'a', target: currentTarget, currentTarget, preventDefault})

    expect(list.openOrder).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('stops Delete clicks reaching the row and skips repeated removal while busy', async () => {
    const {list, controller} = setup()
    const stopPropagation = vi.fn()

    await controller.remove(row, {stopPropagation})
    await controller.remove({...row, updating: true}, {stopPropagation})

    expect(stopPropagation).toHaveBeenCalledTimes(2)
    expect(list.removeOrder).toHaveBeenCalledExactlyOnceWith('5')
  })
})
