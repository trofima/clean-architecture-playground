import {createPinia} from 'pinia'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import ConfirmationDialogHost from './ConfirmationDialogHost.vue'
import {useUiStore} from './ui.store'

describe('ConfirmationDialogHost', () => {
  const renderHost = async () => {
    const pinia = createPinia()
    const screen = await render(ConfirmationDialogHost, {
      global: {
        plugins: [[PrimeVue, {theme: {preset: Aura}}], pinia],
        stubs: {transition: false},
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
      message: 'Are you sure you want to remove this order?',
      tone: 'danger',
    })

    const dialog = page.getByRole('alertdialog', {name: 'Are you sure you want to remove this order?'})
    await expect.element(dialog).toBeVisible()
    await expect.element(dialog).toMatchTextContent('Are you sure you want to remove this order?')

    await dialog.getByRole('button', {name: 'Confirm'}).click()
    await expect(pending).resolves.toBe(true)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('renders warning dialog and resolves false on cancel', async () => {
    const {uiStore} = await renderHost()

    const pending = uiStore.ask({
      message: 'Changes will be lost. Are you sure you want to close this order?',
      tone: 'warning',
    })

    const dialog = page.getByRole('alertdialog', {name: 'Changes will be lost. Are you sure you want to close this order?'})
    await expect.element(dialog).toBeVisible()

    await dialog.getByRole('button', {name: 'Cancel'}).click()
    await expect(pending).resolves.toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('cancels the pending confirmation on Escape', async () => {
    const {uiStore} = await renderHost()
    const pending = uiStore.ask({message: 'Discard changes?', tone: 'warning'})
    await expect.element(page.getByRole('alertdialog')).toBeVisible()
    await expect.element(page.getByRole('button', {name: 'Confirm'})).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(pending).resolves.toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })
})
