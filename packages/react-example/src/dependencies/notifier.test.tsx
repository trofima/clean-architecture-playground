import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {ConfirmationHost} from '@/common/confirmation-host'
import {ReactNotifier} from './notifier'

describe('ReactNotifier', () => {
  afterEach(() => cleanup())

  it('sends error notifications to the toast handler', async () => {
    const toastError = vi.fn()
    const notifier = new ReactNotifier(toastError)

    await notifier.showNotification({type: 'error', message: 'Failed to save'})

    assert.equal(toastError.mock.calls.length, 1)
    assert.equal(toastError.mock.calls[0]?.[0], 'Failed to save')
  })

  it('opens confirmation dialog and resolves true when confirmed and false when cancelled', async () => {
    const notifier = new ReactNotifier(vi.fn())
    render(<ConfirmationHost notifier={notifier} />)

    let confirmPromise!: Promise<boolean>
    act(() => {
      confirmPromise = notifier.confirm('Remove this order?', {type: 'danger'})
    })
    const dialog = await screen.findByRole('alertdialog')
    assert.include(dialog.textContent, 'Remove this order?')
    fireEvent.click(screen.getByRole('button', {name: 'Confirm'}))
    assert.isTrue(await confirmPromise)

    let cancelPromise!: Promise<boolean>
    act(() => {
      cancelPromise = notifier.confirm('Discard changes?', {type: 'warning'})
    })
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))
    assert.isFalse(await cancelPromise)
  })
})
