import {afterEach, describe, expect, it, vi} from 'vitest'
import ToastEventBus from 'primevue/toasteventbus'
import {VueNotifier} from './notifier'

describe('VueNotifier', () => {
  afterEach(() => vi.restoreAllMocks())

  it('forwards error notifications to custom handler and default ToastEventBus', async () => {
    const toastError = vi.fn()
    const customNotifier = new VueNotifier(toastError)
    await customNotifier.notify({type: 'error', message: 'Save failed'})
    expect(toastError).toHaveBeenCalledExactlyOnceWith('Save failed')

    const emitSpy = vi.spyOn(ToastEventBus, 'emit')
    const defaultNotifier = new VueNotifier()
    await defaultNotifier.notify({type: 'error', message: 'Default toast'})
    expect(emitSpy).toHaveBeenCalledExactlyOnceWith('add', {
      severity: 'error',
      summary: 'Error',
      detail: 'Default toast',
      life: 5000,
    })
  })
})
