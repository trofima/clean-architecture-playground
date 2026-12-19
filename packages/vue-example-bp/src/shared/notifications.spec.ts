import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import Toast from 'primevue/toast'
import ToastEventBus from 'primevue/toasteventbus'
import ToastService from 'primevue/toastservice'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {page} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import {notifyError} from './notifications'

describe('notifyError', () => {
  afterEach(() => vi.restoreAllMocks())

  it('emits an error toast event and renders it in PrimeVue Toast', async () => {
    const emitSpy = vi.spyOn(ToastEventBus, 'emit')
    await render(Toast, {
      props: {position: 'bottom-right'},
      global: {
        plugins: [[PrimeVue, {theme: {preset: Aura}}], ToastService],
      },
    })

    notifyError('Something went wrong')

    expect(emitSpy).toHaveBeenCalledWith('add', expect.objectContaining({
      severity: 'error',
      summary: 'Error',
      detail: 'Something went wrong',
      life: 5000,
    }))
    await expect.element(page.getByText('Something went wrong')).toBeVisible()
  })
})
