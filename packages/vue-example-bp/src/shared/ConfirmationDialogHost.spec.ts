import {defineComponent, h} from 'vue'
import {createPinia} from 'pinia'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import {describe, expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import ConfirmationDialogHost from './ConfirmationDialogHost.vue'
import {useUiStore} from './ui.store'

describe('ConfirmationDialogHost', () => {
  const renderHost = async () => {
    const pinia = createPinia()
    const screen = await render(ConfirmationDialogHost, {
      global: {
        plugins: [[PrimeVue, {theme: {preset: Aura}}], pinia],
      },
    })
    return {screen, uiStore: useUiStore(pinia)}
  }

  it('renders nothing when no confirmation is pending', async () => {
    await renderHost()

    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('renders danger dialog and resolves true on confirm', async () => {
    const {uiStore} = await renderHost()

    const pending = uiStore.ask({
      title: 'Remove order?',
      message: 'Are you sure you want to remove order #1?',
      confirmLabel: 'Remove',
      tone: 'danger',
    })

    const dialog = page.getByRole('alertdialog', {name: 'Remove order?'})
    await expect.element(dialog).toBeVisible()
    await expect.element(dialog).toMatchTextContent('Are you sure you want to remove order #1?')

    await dialog.getByRole('button', {name: 'Remove'}).click()
    await expect(pending).resolves.toBe(true)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('renders warning dialog and resolves false on cancel', async () => {
    const {uiStore} = await renderHost()

    const pending = uiStore.ask({
      title: 'Discard changes?',
      message: 'Changes will be lost.',
      confirmLabel: 'Discard',
      tone: 'warning',
    })

    const dialog = page.getByRole('alertdialog', {name: 'Discard changes?'})
    await expect.element(dialog).toBeVisible()

    await dialog.getByRole('button', {name: 'Cancel'}).click()
    await expect(pending).resolves.toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('resolves false only when Dialog emits update:visible false', async () => {
    const pinia = createPinia()
    const DialogStub = defineComponent({
      emits: ['update:visible'],
      setup(_props, {emit, slots}) {
        return () => h('div', [
          h('button', {type: 'button', onClick: () => emit('update:visible', true)}, 'KeepOpen'),
          h('button', {type: 'button', onClick: () => emit('update:visible', false)}, 'DismissDialog'),
          slots.default?.(),
        ])
      },
    })
    await render(ConfirmationDialogHost, {
      global: {
        plugins: [[PrimeVue, {theme: {preset: Aura}}], pinia],
        stubs: {Dialog: DialogStub},
      },
    })
    const uiStore = useUiStore(pinia)

    const pending = uiStore.ask({
      title: 'Discard changes?',
      message: 'Changes will be lost.',
      confirmLabel: 'Discard',
      tone: 'warning',
    })

    await expect.element(page.getByRole('alertdialog', {name: 'Discard changes?'})).toBeVisible()
    await page.getByRole('button', {name: 'KeepOpen'}).click()
    expect(uiStore.pending).toBeDefined()

    await page.getByRole('button', {name: 'DismissDialog'}).click()
    await expect(pending).resolves.toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })
})
