import {notifications} from '@mantine/notifications'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {ReactNotifier} from './notifier'

describe('ReactNotifier', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends error notifications to the custom toast handler', async () => {
    const toastError = vi.fn()
    const notifier = new ReactNotifier(toastError)

    await notifier.notify({type: 'error', message: 'Failed to save'})

    assert.equal(toastError.mock.calls.length, 1)
    assert.equal(toastError.mock.calls[0]?.[0], 'Failed to save')
  })

  it('uses Mantine notifications.show by default', async () => {
    const showSpy = vi.spyOn(notifications, 'show').mockImplementation(() => 'id')
    const notifier = new ReactNotifier()

    await notifier.notify({type: 'error', message: 'Default toast'})

    assert.equal(showSpy.mock.calls.length, 1)
    assert.deepEqual(showSpy.mock.calls[0]?.[0], {color: 'red', message: 'Default toast', autoClose: 5000})
  })
})
