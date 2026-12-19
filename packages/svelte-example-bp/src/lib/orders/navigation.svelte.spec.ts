import {beforeEach, describe, expect, it, vi} from 'vitest'
import {kit, resetKit} from '../../test/kit-mocks.ts'
import {closeOrder, openOrder} from './navigation.ts'

vi.mock('$app/navigation', async () => (await import('../../test/kit-mocks.ts')).mockNavigation())
vi.mock('$app/state', async () => ({page: (await import('../../test/kit-mocks.ts')).kit.page}))

const failedLoading = new TypeError('Failed to fetch dynamically imported module')

beforeEach(() => {
  resetKit()
  vi.spyOn(history, 'back').mockImplementation(() => {})
})

describe('opening an order', () => {
  it('loads the order page\'s code, then goes to the order, remembering it was opened from the list', async () => {
    await openOrder('a b')

    expect(kit.preloadCode).toHaveBeenCalledExactlyOnceWith('/orders/[id]')
    expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/orders/a%20b', {state: {openedInApp: true}, persistState: true})
    expect(kit.preloadCode.mock.invocationCallOrder[0]).toBeLessThan(kit.goto.mock.invocationCallOrder[0]!)
  })

  it('rejects with why the page\'s code failed to load, without going anywhere', async () => {
    kit.preloadCode.mockRejectedValue(failedLoading)
    await expect(openOrder('1')).rejects.toBe(failedLoading)
    expect(kit.goto).not.toHaveBeenCalled()
  })
})

describe('closing an order', () => {
  it('goes back to the list it was opened from', async () => {
    kit.page.state = {openedInApp: true}

    await closeOrder()

    expect(kit.preloadCode).toHaveBeenCalledExactlyOnceWith('/')
    expect(history.back).toHaveBeenCalledOnce()
    expect(kit.goto).not.toHaveBeenCalled()
  })

  it('replaces an order opened directly with the list', async () => {
    await closeOrder()

    expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/', {replace: true})
    expect(history.back).not.toHaveBeenCalled()
  })

  it('rejects with why the list\'s code failed to load, without going anywhere', async () => {
    kit.page.state = {openedInApp: true}
    kit.preloadCode.mockRejectedValue(failedLoading)

    await expect(closeOrder()).rejects.toBe(failedLoading)

    expect(history.back).not.toHaveBeenCalled()
    expect(kit.goto).not.toHaveBeenCalled()
  })
})
