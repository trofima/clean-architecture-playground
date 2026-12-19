import {MantineProvider} from '@mantine/core'
import {beforeEach, describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-react'
import {useUiStore} from './confirmation-store'
import {ConfirmationDialogHost} from './ConfirmationDialog'

describe('ConfirmationDialogHost', () => {
  beforeEach(() => {
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  const renderHost = () => render(
    <MantineProvider>
      <ConfirmationDialogHost />
    </MantineProvider>,
  )

  it('renders nothing when no confirmation is pending', async () => {
    await renderHost()

    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('renders danger confirmation dialog and resolves true on Confirm', async () => {
    await renderHost()

    const pending = useUiStore.getState().ask({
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

  it('renders warning confirmation dialog and resolves false on Cancel', async () => {
    await renderHost()

    const pending = useUiStore.getState().ask({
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

  it('resolves false when dismissed with Escape', async () => {
    await renderHost()

    const pending = useUiStore.getState().ask({
      title: 'Discard changes?',
      message: 'Changes will be lost.',
      confirmLabel: 'Discard',
      tone: 'warning',
    })

    await expect.element(page.getByRole('alertdialog', {name: 'Discard changes?'})).toBeVisible()
    await userEvent.keyboard('{Escape}')

    await expect(pending).resolves.toBe(false)
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })
})
