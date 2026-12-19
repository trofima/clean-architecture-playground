import {MantineProvider} from '@mantine/core'
import {notifications} from '@mantine/notifications'
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {ConfirmationHost} from '@/common/confirmation-host'
import {ReactNotifier} from './notifier'

describe('ReactNotifier', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('sends error notifications to the custom toast handler', async () => {
    const toastError = vi.fn()
    const notifier = new ReactNotifier(toastError)

    await notifier.showNotification({type: 'error', message: 'Failed to save'})

    assert.equal(toastError.mock.calls.length, 1)
    assert.equal(toastError.mock.calls[0]?.[0], 'Failed to save')
  })

  it('uses Mantine notifications.show by default', async () => {
    const showSpy = vi.spyOn(notifications, 'show').mockImplementation(() => 'id')
    const notifier = new ReactNotifier()

    await notifier.showNotification({type: 'error', message: 'Default toast'})

    assert.equal(showSpy.mock.calls.length, 1)
    assert.deepEqual(showSpy.mock.calls[0]?.[0], {color: 'red', message: 'Default toast', autoClose: 5000})
  })

  it('opens confirmation dialog and resolves true on Confirm, false on Cancel, and false on dismiss', async () => {
    const notifier = new ReactNotifier(vi.fn())
    render(
      <MantineProvider>
        <ConfirmationHost notifier={notifier} />
      </MantineProvider>,
    )

    assert.isNull(screen.queryByRole('alertdialog'))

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

    let dismissPromise!: Promise<boolean>
    act(() => {
      dismissPromise = notifier.confirm('Leave page?', {type: 'warning'})
    })
    await screen.findByRole('alertdialog')
    fireEvent.keyDown(document, {key: 'Escape'})
    assert.isFalse(await dismissPromise)
  })

  it('resolves an existing pending confirmation as false when superseded', async () => {
    const notifier = new ReactNotifier(vi.fn())
    const subscriber = vi.fn()
    const unsubscribe = notifier.subscribe(subscriber)

    const first = notifier.confirm('First?', {type: 'danger'})
    assert.equal(notifier.getSnapshot()?.message, 'First?')

    const second = notifier.confirm('Second?', {type: 'warning'})
    assert.isFalse(await first)
    assert.equal(notifier.getSnapshot()?.message, 'Second?')

    notifier.getSnapshot()?.resolve(true)
    assert.isTrue(await second)
    assert.isUndefined(notifier.getSnapshot())

    const callsBeforeUnsub = subscriber.mock.calls.length
    unsubscribe()
    const third = notifier.confirm('Third?', {type: 'warning'})
    notifier.getSnapshot()?.resolve(false)
    await third
    assert.equal(subscriber.mock.calls.length, callsBeforeUnsub)
  })
})
