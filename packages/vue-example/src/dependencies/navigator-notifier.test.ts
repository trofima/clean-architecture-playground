import {assert, describe, it, vi} from 'vitest'
import {createMemoryHistory, createRouter} from 'vue-router'
import {VueNavigator} from './navigator'
import {VueNotifier} from './notifier'

describe('VueNavigator', () => {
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

  it('resolves cleanly when leaving is cancelled by a guard', async () => {
    const {router, setAllowLeave} = await makeTestRouter('/')
    const navigator = new VueNavigator(router)
    await navigator.openOrder('5')
    setAllowLeave(false)

    await navigator.close()
    assert.equal(router.currentRoute.value.fullPath, '/orders/5')
  })
})

describe('VueNotifier', () => {
  it('forwards error notifications and resolves confirmation promises', async () => {
    const toastError = vi.fn()
    const notifier = new VueNotifier(toastError)

    await notifier.showNotification({type: 'error', message: 'Save failed'})
    assert.equal(toastError.mock.calls[0]?.[0], 'Save failed')

    const confirmPromise = notifier.confirm('Delete?', {type: 'danger'})
    assert.equal(notifier.pending.value?.message, 'Delete?')
    notifier.pending.value?.resolve(true)
    assert.isTrue(await confirmPromise)
    assert.isUndefined(notifier.pending.value)
  })
})
