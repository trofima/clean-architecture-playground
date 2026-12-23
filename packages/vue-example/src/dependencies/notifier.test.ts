import {afterEach, assert, describe, it, vi} from 'vitest'
import ToastEventBus from 'primevue/toasteventbus'
import {VueNotifier} from './notifier'

describe('VueNotifier', () => {
  afterEach(() => vi.restoreAllMocks())

  it('forwards error notifications to custom handler and default ToastEventBus', async () => {
    const toastError = vi.fn()
    const customNotifier = new VueNotifier(toastError)
    await customNotifier.notify({type: 'error', message: 'Save failed'})
    assert.equal(toastError.mock.calls[0]?.[0], 'Save failed')

    const emitSpy = vi.spyOn(ToastEventBus, 'emit')
    const defaultNotifier = new VueNotifier()
    await defaultNotifier.notify({type: 'error', message: 'Default toast'})
    assert.equal(emitSpy.mock.calls.length, 1)
    assert.deepEqual(emitSpy.mock.calls[0], ['add', {
      severity: 'error',
      summary: 'Error',
      detail: 'Default toast',
      life: 5000,
    }])
  })
})
