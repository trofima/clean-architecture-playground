import {afterEach, assert, describe, expect, it, vi} from 'vitest'
import {createMemoryHistory, createRouter, type NavigationFailure} from 'vue-router'
import {VueNavigator} from './navigator'

describe('VueNavigator', () => {
  afterEach(() => vi.restoreAllMocks())

  const makeTestRouter = async (initialUrl = '/') => {
    let allowLeave = true
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {path: '/', name: 'order-list', component: {template: '<div />'}},
        {
          path: '/orders/:id',
          name: 'order',
          component: {template: '<div />'},
          beforeEnter: () => true,
        },
      ],
    })
    router.beforeEach((_to, from) => {
      if (from.name === 'order' && !allowLeave) return false
      return true
    })
    await router.push(initialUrl)
    await router.isReady()
    return {router, setAllowLeave: (next: boolean) => { allowLeave = next }}
  }

  it('opens an order and goes back when opened from inside the app', async () => {
    const {router} = await makeTestRouter('/')
    const navigator = new VueNavigator(router)

    await navigator.openOrder('5')
    assert.equal(router.currentRoute.value.fullPath, '/orders/5')

    await navigator.close()
    assert.equal(router.currentRoute.value.fullPath, '/')
  })

  it('replaces directly opened order with root on close', async () => {
    const {router} = await makeTestRouter('/orders/5')
    const navigator = new VueNavigator(router)

    await navigator.close()
    assert.equal(router.currentRoute.value.fullPath, '/')
  })

  it('resolves cleanly when leaving is cancelled by a guard or duplicated', async () => {
    const {router, setAllowLeave} = await makeTestRouter('/')
    const navigator = new VueNavigator(router)
    await navigator.openOrder('5')
    // Duplicated navigation to the same route resolves cleanly
    await navigator.openOrder('5')

    setAllowLeave(false)
    await navigator.close()
    assert.equal(router.currentRoute.value.fullPath, '/orders/5')
  })

  it('propagates unexpected errors when opening an order', async () => {
    const {router} = await makeTestRouter()
    const navigator = new VueNavigator(router)
    const error = new Error('Unexpected nav error')
    vi.spyOn(router, 'push').mockResolvedValueOnce(error as NavigationFailure)

    await expect(navigator.openOrder('5')).rejects.toBe(error)
  })

  it('wraps non-Error navigation failures in an Error', async () => {
    const {router} = await makeTestRouter()
    const navigator = new VueNavigator(router)
    vi.spyOn(router, 'push').mockResolvedValueOnce('string-failure' as never)

    await expect(navigator.openOrder('5')).rejects.toThrow(new Error('string-failure'))
  })

  it('rejects when afterEach reports an unexpected failure on back navigation', async () => {
    const {router} = await makeTestRouter()
    const navigator = new VueNavigator(router)
    await navigator.openOrder('5')
    const error = new Error('AfterEach failure')
    const {afterEach} = router
    vi.spyOn(router, 'afterEach').mockImplementationOnce(hook =>
      afterEach((to, from) => hook(to, from, error as NavigationFailure)),
    )

    await expect(navigator.close()).rejects.toBe(error)
  })

  it('rejects when a guard throws on back navigation', async () => {
    const {router} = await makeTestRouter()
    const navigator = new VueNavigator(router)
    await navigator.openOrder('5')
    const error = new Error('Guard failed')
    router.beforeEach(() => { throw error })

    await expect(navigator.close()).rejects.toBe(error)
  })
})
