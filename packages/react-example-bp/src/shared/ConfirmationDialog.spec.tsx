import {MantineProvider} from '@mantine/core'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {expect, it} from 'vitest'
import {confirm} from './confirmation-store'
import {ConfirmationDialog} from './ConfirmationDialog'

it('declines the pending confirmation when dismissed with Escape', async () => {
  const user = userEvent.setup()
  const answer = confirm('Discard changes?', {type: 'warning'})
  render(<MantineProvider env="test"><ConfirmationDialog /></MantineProvider>)

  await screen.findByRole('alertdialog', {name: 'Discard changes?'})
  await user.keyboard('{Escape}')

  await expect(answer).resolves.toBe(false)
  expect(screen.queryByRole('alertdialog')).toBeNull()
})
