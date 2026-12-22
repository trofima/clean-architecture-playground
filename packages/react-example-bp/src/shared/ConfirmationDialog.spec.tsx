import {MantineProvider} from '@mantine/core'
import {beforeEach, describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-react'
import {confirm, useConfirmationStore} from './confirmation-store'
import {ConfirmationDialog} from './ConfirmationDialog'

describe('ConfirmationDialog', () => {
  beforeEach(() => {
    useConfirmationStore.setState({pending: undefined})
  })

  const renderDialog = () => render(
    <MantineProvider>
      <ConfirmationDialog />
    </MantineProvider>,
  )

  it('shows nothing while nothing is asked', async () => {
    await renderDialog()

    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  })

  ;([
    {description: 'a danger confirmation with a red Confirm button', type: 'danger', color: 'red'},
    {description: 'a warning confirmation with a dark Confirm button', type: 'warning', color: 'dark'},
  ] as const).forEach(({description, type, color}) => {
    it(`shows ${description}, confirmed by it`, async () => {
      await renderDialog()
      const confirmed = confirm('Are you sure?', {type})

      const dialog = page.getByRole('alertdialog', {name: 'Are you sure?'})
      await expect.element(dialog).toMatchTextContent('Are you sure?')
      const confirmButton = dialog.getByRole('button', {name: 'Confirm'})
      expect(confirmButton.element().style.getPropertyValue('--button-bg')).toBe(`var(--mantine-color-${color}-filled)`)
      await confirmButton.click()

      await expect(confirmed).resolves.toBe(true)
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('declines on Cancel', async () => {
    await renderDialog()
    const confirmed = confirm('Leave?', {type: 'warning'})

    await page.getByRole('button', {name: 'Cancel'}).click()

    await expect(confirmed).resolves.toBe(false)
  })

  it('declines when dismissed with Escape', async () => {
    await renderDialog()
    const confirmed = confirm('Leave?', {type: 'warning'})
    await expect.element(page.getByRole('alertdialog')).toBeVisible()

    await userEvent.keyboard('{Escape}')

    await expect(confirmed).resolves.toBe(false)
  })
})
