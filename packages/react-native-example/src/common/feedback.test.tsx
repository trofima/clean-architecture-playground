import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {PaperProvider} from 'react-native-paper'
import {afterEach, expect, it} from 'vitest'
import {PaperNotifier} from '@/dependencies/notifier'
import {PaperPrompter} from '@/dependencies/prompter'
import {ConfirmationHost} from './confirmation-host'
import {ErrorSnackbar} from './error-snackbar'

afterEach(cleanup)

it('declines the superseded prompt and passes the answer from Paper to the current caller', async () => {
  const prompter = new PaperPrompter()
  const first = prompter.confirm('Remove this order?', {type: 'danger'})
  render(<PaperProvider settings={{icon: () => null}}><ConfirmationHost prompter={prompter} /></PaperProvider>)
  await screen.findByRole('button', {name: 'Remove'})
  let second!: Promise<boolean>
  act(() => { second = prompter.confirm('Leave without saving?', {type: 'warning'}) })
  await expect(first).resolves.toBe(false)
  fireEvent.click(await screen.findByRole('button', {name: 'Discard'}))
  await expect(second).resolves.toBe(true)
  expect(prompter.getSnapshot()).toBeUndefined()
})

it('dismisses the error through the Paper snackbar action', async () => {
  const notifier = new PaperNotifier()
  render(<PaperProvider settings={{icon: () => null}}><ErrorSnackbar notifier={notifier} /></PaperProvider>)
  await act(() => notifier.notify({type: 'error', message: 'Save failed'}))
  await screen.findByText('Save failed')
  fireEvent.click(await screen.findByText('Dismiss'))
  expect(notifier.getSnapshot()).toBeUndefined()
})
