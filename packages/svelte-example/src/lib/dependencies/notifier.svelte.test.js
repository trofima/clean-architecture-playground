import {afterEach, expect, suite, test} from 'vitest'
import {page} from 'vitest/browser'
import {cleanup, render} from 'vitest-browser-svelte'
import Notifications from '../notifications/Notifications.svelte'
import {AppNotifier} from './notifier.svelte.js'

suite('app notifier', () => {
  afterEach(() => cleanup())

  test('show a notification in a toast', async () => {
    const {notifier} = await setUp()

    await notifier.notify({type: 'error', message: 'Order "5" is not found'})

    await expect.element(page.getByRole('alert').getByText('Order "5" is not found')).toBeVisible()
  })

  test('let the user dismiss a notification', async () => {
    const {notifier} = await setUp()
    await notifier.notify({type: 'error', message: 'Order "5" is not found'})

    await page.getByRole('button', {name: 'Dismiss'}).click()

    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })

  test('hide a notification after a while', async () => {
    const {notifier} = await setUp({displayTime: 50})

    await notifier.notify({type: 'error', message: 'Order "5" is not found'})
    await expect.element(page.getByRole('alert')).toBeInTheDocument()

    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })
})

// What the app does: the notifier's notifications are shown by their component
const setUp = async (options) => {
  const notifier = new AppNotifier(options)
  await render(Notifications, {props: {notifier}})
  return {notifier}
}
