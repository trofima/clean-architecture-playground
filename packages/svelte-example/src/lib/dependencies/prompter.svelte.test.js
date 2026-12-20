import {afterEach, assert, expect, suite, test} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {cleanup, render} from 'vitest-browser-svelte'
import ConfirmationDialog from '../notifications/ConfirmationDialog.svelte'
import {AppPrompter} from './prompter.svelte.js'

suite('app prompter', () => {
  afterEach(() => cleanup())

  test('ask to confirm in an alert dialog', async () => {
    const {prompter} = await setUp()

    prompter.confirm('Are you sure you want to remove this order?', {type: 'danger'})

    const dialog = page.getByRole('alertdialog')
    await expect.element(dialog).toBeVisible()
    await expect.element(dialog).toHaveAccessibleName('Please confirm')
    await expect.element(dialog).toHaveAccessibleDescription('Are you sure you want to remove this order?')
  })

  test('mark the confirmation of a dangerous action', async () => {
    const {prompter} = await setUp()

    const danger = prompter.confirm('Are you sure you want to remove this order?', {type: 'danger'})
    await expect.element(confirmButton()).toHaveClass(/bg-red-/)
    await confirmButton().click()
    await danger

    prompter.confirm('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
    await expect.element(confirmButton()).not.toHaveClass(/bg-red-/)
  })

  test('answer yes when confirmed, closing the dialog', async () => {
    const {prompter} = await setUp()

    const answer = prompter.confirm('Are you sure?', {type: 'warning'})
    await confirmButton().click()

    assert.isTrue(await answer)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('answer no when cancelled', async () => {
    const {prompter} = await setUp()

    const answer = prompter.confirm('Are you sure?', {type: 'warning'})
    await page.getByRole('button', {name: 'Cancel'}).click()

    assert.isFalse(await answer)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('answer no when dismissed', async () => {
    const {prompter} = await setUp()

    const answer = prompter.confirm('Are you sure?', {type: 'warning'})
    await expect.element(page.getByRole('alertdialog')).toBeVisible()
    await userEvent.keyboard('{Escape}')

    assert.isFalse(await answer)
  })
})

// What the app does: the prompter's confirmation is shown by the confirmation dialog
const setUp = async () => {
  const prompter = new AppPrompter()
  await render(ConfirmationDialog, {props: {prompter}})
  return {prompter}
}

const confirmButton = () => page.getByRole('button', {name: 'Confirm'})
