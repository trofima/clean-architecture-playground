import {MantineProvider} from '@mantine/core'
import {Notifications, notifications} from '@mantine/notifications'
import {act, cleanup, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it} from 'vitest'
import {ReactNotifier} from './notifier'

describe('ReactNotifier', () => {
  afterEach(() => {
    act(() => notifications.clean())
    cleanup()
  })

  it('shows an error as a red notification', async () => {
    render(<MantineProvider><Notifications /></MantineProvider>)

    await act(() => new ReactNotifier().notify({type: 'error', message: 'Failed to save'}))

    const notification = await screen.findByRole('alert')
    assert.include(notification.textContent, 'Failed to save')
    assert.equal(notification.style.getPropertyValue('--notification-color'), 'var(--mantine-color-red-filled)')
  })
})
