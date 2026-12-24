import {beforeEach, describe, expect, it, vi} from 'vitest'
import {deferred} from '../../test/deferred.ts'
import {kit, navigate, resetKit} from '../../test/kit-mocks.ts'
import {guardLeaving} from './leave-guard.ts'

vi.mock('$app/navigation', async () => (await import('../../test/kit-mocks.ts')).mockNavigation())

const to = '/orders/2'

// A guard whose confirmation the test answers
const setUp = ({needsConfirming = true} = {}) => {
  let answer = deferred<boolean>()
  const confirm = vi.fn(() => {
    answer = deferred<boolean>()
    return answer.promise
  })
  const state = {needsConfirming}
  guardLeaving({needsConfirming: () => state.needsConfirming, confirm})
  return {
    confirm,
    state,
    answer: async (confirmed: boolean) => {
      // Once confirmed, there is nothing left to confirm
      if (confirmed) state.needsConfirming = false
      answer.resolve(confirmed)
      await answer.promise
    },
  }
}

beforeEach(() => resetKit())

describe('leave guard', () => {
  it('lets navigations through, when there is nothing to confirm', () => {
    const {confirm} = setUp({needsConfirming: false})
    expect(navigate({type: 'link', to}).cancelled).toBe(false)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('lets the app be left: it cannot ask then', () => {
    const {confirm} = setUp()
    expect(navigate({type: 'leave', willUnload: true}).cancelled).toBe(false)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('holds a navigation, asking to confirm it', () => {
    const {confirm} = setUp()
    expect(navigate({type: 'link', to}).cancelled).toBe(true)
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('drops a navigation refused', async () => {
    const {answer} = setUp()
    navigate({type: 'link', to})
    await answer(false)
    expect(kit.goto).not.toHaveBeenCalled()
  })

  it('makes a link navigation again, once confirmed', async () => {
    const {answer} = setUp()
    navigate({type: 'link', to})
    await answer(true)
    await vi.waitFor(() => expect(kit.goto).toHaveBeenCalledExactlyOnceWith(new URL(to, location.href)))
  })

  it('repeats confirmed Back only after SvelteKit undoes the cancelled traversal', async () => {
    const {answer} = setUp()
    const go = vi.spyOn(history, 'go').mockImplementation(() => {})
    try {
      expect(navigate({type: 'popstate', delta: -2, to: '/'}).cancelled).toBe(true)
      await answer(true)
      expect(go).not.toHaveBeenCalled()

      window.dispatchEvent(new PopStateEvent('popstate'))
      await vi.waitFor(() => expect(go).toHaveBeenCalledExactlyOnceWith(-2))
      expect(kit.goto).not.toHaveBeenCalled()
    } finally {
      go.mockRestore()
    }
  })

  it('asks once for navigations made while asking, making the first again', async () => {
    const {confirm, answer} = setUp()
    navigate({type: 'link', to})
    expect(navigate({type: 'link', to: '/orders/3'}).cancelled).toBe(true)

    await answer(true)

    expect(confirm).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(kit.goto).toHaveBeenCalledExactlyOnceWith(new URL(to, location.href)))
  })

  it('asks again for a navigation made after answering', async () => {
    const {confirm, answer} = setUp()
    navigate({type: 'link', to})
    await answer(false)

    navigate({type: 'link', to})

    expect(confirm).toHaveBeenCalledTimes(2)
  })
})
