import {afterEach, assert, expect, suite, test} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {cleanup, render} from 'vitest-browser-svelte'
import ConfirmationDialog from '../notifications/ConfirmationDialog.svelte'
import Notifications from '../notifications/Notifications.svelte'
import {AppNotifier} from './notifier.svelte.js'

suite('app notifier', () => {
  afterEach(() => cleanup())

  test('show a notification in a toast', async () => {
    const {notifier} = await setUp()

    await notifier.showNotification({type: 'error', message: 'Order "5" is not found'})

    await expect.element(page.getByRole('alert').getByText('Order "5" is not found')).toBeVisible()
  })

  test('let the user dismiss a notification', async () => {
    const {notifier} = await setUp()
    await notifier.showNotification({type: 'error', message: 'Order "5" is not found'})

    await page.getByRole('button', {name: 'Dismiss'}).click()

    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })

  test('hide a notification after a while', async () => {
    const {notifier} = await setUp({displayTime: 50})

    await notifier.showNotification({type: 'error', message: 'Order "5" is not found'})
    await expect.element(page.getByRole('alert')).toBeInTheDocument()

    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })

  test('ask to confirm in an alert dialog', async () => {
    const {notifier} = await setUp()

    notifier.confirm('Are you sure you want to remove this order?', {type: 'danger'})

    const dialog = page.getByRole('alertdialog')
    await expect.element(dialog).toBeVisible()
    await expect.element(dialog).toHaveAccessibleName('Please confirm')
    await expect.element(dialog).toHaveAccessibleDescription('Are you sure you want to remove this order?')
  })

  test('mark the confirmation of a dangerous action', async () => {
    const {notifier} = await setUp()

    const danger = notifier.confirm('Are you sure you want to remove this order?', {type: 'danger'})
    await expect.element(confirmButton()).toHaveClass(/bg-red-/)
    await confirmButton().click()
    await danger

    notifier.confirm('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
    await expect.element(confirmButton()).not.toHaveClass(/bg-red-/)
  })

  test('answer yes when confirmed, closing the dialog', async () => {
    const {notifier} = await setUp()

    const answer = notifier.confirm('Are you sure?', {type: 'warning'})
    await confirmButton().click()

    assert.isTrue(await answer)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('answer no when cancelled', async () => {
    const {notifier} = await setUp()

    const answer = notifier.confirm('Are you sure?', {type: 'warning'})
    await page.getByRole('button', {name: 'Cancel'}).click()

    assert.isFalse(await answer)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('answer no when dismissed', async () => {
    const {notifier} = await setUp()

    const answer = notifier.confirm('Are you sure?', {type: 'warning'})
    await expect.element(page.getByRole('alertdialog')).toBeVisible()
    await userEvent.keyboard('{Escape}')

    assert.isFalse(await answer)
  })
})

// What the app does: the notifier's notifications and confirmations are shown by their components
const setUp = async (options) => {
  const notifier = new AppNotifier(options)
  await render(Notifications, {props: {notifier}})
  await render(ConfirmationDialog, {props: {notifier}})
  return {notifier}
}

const confirmButton = () => page.getByRole('button', {name: 'Confirm'})
