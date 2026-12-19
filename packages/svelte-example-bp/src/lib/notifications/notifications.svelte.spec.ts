import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-svelte'
import ConfirmDialog from './ConfirmDialog.svelte'
import {Confirmation} from './confirmation.svelte.ts'
import ToastList from './ToastList.svelte'
import {Toasts} from './toasts.svelte.ts'

const renderToasts = async (options?: {displayTime: number}) => {
  const toasts = new Toasts(options)
  await render(ToastList, {toasts})
  return toasts
}

const renderConfirmation = async () => {
  const confirmation = new Confirmation()
  await render(ConfirmDialog, {confirmation})
  return confirmation
}

const confirmButton = () => page.getByRole('button', {name: 'Confirm'})

describe('toasts', () => {
  it('show an error notification', async () => {
    const toasts = await renderToasts()
    toasts.error('Order "5" is not found')
    await expect.element(page.getByRole('alert').getByText('Order "5" is not found')).toBeVisible()
  })

  it('show notifications together, each in its own toast', async () => {
    const toasts = await renderToasts()
    toasts.error('First')
    toasts.error('Second')
    await expect.element(page.getByRole('alert').nth(0).getByText('First')).toBeVisible()
    await expect.element(page.getByRole('alert').nth(1).getByText('Second')).toBeVisible()
  })

  it('let the user dismiss a notification', async () => {
    const toasts = await renderToasts()
    toasts.error('Order "5" is not found')
    await page.getByRole('button', {name: 'Dismiss'}).click()
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })

  it('hide a notification after a while', async () => {
    const toasts = await renderToasts({displayTime: 50})
    toasts.error('Order "5" is not found')
    await expect.element(page.getByRole('alert')).toBeInTheDocument()
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })
})

describe('confirmation', () => {
  it('asks in an alert dialog', async () => {
    const confirmation = await renderConfirmation()
    void confirmation.ask('Are you sure you want to remove this order?', {type: 'danger'})

    const dialog = page.getByRole('alertdialog')
    await expect.element(dialog).toBeVisible()
    await expect.element(dialog).toHaveAccessibleName('Please confirm')
    await expect.element(dialog).toHaveAccessibleDescription('Are you sure you want to remove this order?')
  })

  it('marks confirming a dangerous action', async () => {
    const confirmation = await renderConfirmation()
    const danger = confirmation.ask('Are you sure you want to remove this order?', {type: 'danger'})
    await expect.element(confirmButton()).toHaveClass(/bg-red-/)
    await confirmButton().click()
    await danger

    void confirmation.ask('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
    await expect.element(confirmButton()).not.toHaveClass(/bg-red-/)
  })

  it('answers yes when confirmed, closing the dialog', async () => {
    const confirmation = await renderConfirmation()
    const answer = confirmation.ask('Are you sure?', {type: 'warning'})
    await confirmButton().click()
    expect(await answer).toBe(true)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('answers no when cancelled', async () => {
    const confirmation = await renderConfirmation()
    const answer = confirmation.ask('Are you sure?', {type: 'warning'})
    await page.getByRole('button', {name: 'Cancel'}).click()
    expect(await answer).toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('answers no when dismissed', async () => {
    const confirmation = await renderConfirmation()
    const answer = confirmation.ask('Are you sure?', {type: 'warning'})
    await expect.element(page.getByRole('alertdialog')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    expect(await answer).toBe(false)
  })

  it('answers no to a question left unanswered, asking the next one', async () => {
    const confirmation = await renderConfirmation()
    const first = confirmation.ask('First?', {type: 'warning'})
    const second = confirmation.ask('Second?', {type: 'danger'})

    expect(await first).toBe(false)
    await expect.element(page.getByRole('alertdialog')).toHaveAccessibleDescription('Second?')
    await confirmButton().click()
    expect(await second).toBe(true)
  })
})
