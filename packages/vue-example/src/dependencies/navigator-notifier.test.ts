import {afterEach, assert, describe, it, vi} from 'vitest'
import ToastEventBus from 'primevue/toasteventbus'
import {createMemoryHistory, createRouter, type Router} from 'vue-router'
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

  it('rejects on unexpected navigation failures and router errors during goBack', async () => {
    const {router} = await makeTestRouter('/')
    const navigator = new VueNavigator(router)

    const boom = new Error('Unexpected nav error')
    vi.spyOn(router, 'push').mockResolvedValueOnce(boom as never)
    const pushErr = await navigator.openOrder('5').catch((e: unknown) => e)
    assert.strictEqual(pushErr, boom)

    vi.spyOn(router, 'push').mockResolvedValueOnce('string-failure' as never)
    const strErr = await navigator.openOrder('5').catch((e: unknown) => e) as Error
    assert.instanceOf(strErr, Error)
    assert.equal(strErr.message, 'string-failure')

    // Unexpected failure inside afterEach during #goBack
    const fakeAfterCallbacks: Array<(to: unknown, from: unknown, failure: unknown) => void> = []
    const fakeErrorCallbacks: Array<(error: unknown) => void> = []
    const makeFakeRouter = (trigger: () => void) => ({
      options: {history: {state: {inApp: true}}},
      afterEach: (cb: (to: unknown, from: unknown, failure: unknown) => void) => {
        fakeAfterCallbacks.push(cb)
        return () => {}
      },
      onError: (cb: (error: unknown) => void) => {
        fakeErrorCallbacks.push(cb)
        return () => {}
      },
      back: () => trigger(),
    }) as unknown as Router

    const afterFailNav = new VueNavigator(makeFakeRouter(() => {
      fakeAfterCallbacks[0]?.({}, {}, new Error('AfterEach failure'))
    }))
    const afterErr = await afterFailNav.close().catch((e: unknown) => e) as Error
    assert.equal(afterErr.message, 'AfterEach failure')

    const onErrorNav = new VueNavigator(makeFakeRouter(() => {
      fakeErrorCallbacks[1]?.(new Error('Router onError failure'))
      // Calling a second time is ignored because settled is true
      fakeErrorCallbacks[1]?.(new Error('Ignored'))
    }))
    const onErrorErr = await onErrorNav.close().catch((e: unknown) => e) as Error
    assert.equal(onErrorErr.message, 'Router onError failure')
  })
})

describe('VueNotifier', () => {
  afterEach(() => vi.restoreAllMocks())

  it('forwards error notifications to custom handler and default ToastEventBus', async () => {
    const toastError = vi.fn()
    const customNotifier = new VueNotifier(toastError)
    await customNotifier.showNotification({type: 'error', message: 'Save failed'})
    assert.equal(toastError.mock.calls[0]?.[0], 'Save failed')

    const emitSpy = vi.spyOn(ToastEventBus, 'emit')
    const defaultNotifier = new VueNotifier()
    await defaultNotifier.showNotification({type: 'error', message: 'Default toast'})
    assert.equal(emitSpy.mock.calls.length, 1)
    assert.deepEqual(emitSpy.mock.calls[0], ['add', {
      severity: 'error',
      summary: 'Error',
      detail: 'Default toast',
      life: 5000,
    }])
  })

  it('resolves confirmation promises and cancels superseded pending confirmations', async () => {
    const notifier = new VueNotifier(vi.fn())

    const first = notifier.confirm('Delete?', {type: 'danger'})
    assert.equal(notifier.pending.value?.message, 'Delete?')

    const second = notifier.confirm('Discard?', {type: 'warning'})
    assert.isFalse(await first)
    assert.equal(notifier.pending.value?.message, 'Discard?')

    notifier.pending.value?.resolve(true)
    assert.isTrue(await second)
    assert.isUndefined(notifier.pending.value)
  })
})
