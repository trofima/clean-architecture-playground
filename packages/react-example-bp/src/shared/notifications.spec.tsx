import {MantineProvider} from '@mantine/core'
import {Notifications, notifications} from '@mantine/notifications'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {page} from 'vitest/browser'
import {render} from 'vitest-browser-react'
import {notifyError} from './notifications'

describe('notifyError', () => {
  afterEach(() => {
    notifications.clean()
    vi.restoreAllMocks()
  })

  it('shows a red auto-closing notification with the error message', async () => {
    const showSpy = vi.spyOn(notifications, 'show')
    await render(
      <MantineProvider>
        <Notifications position="bottom-right" />
      </MantineProvider>,
    )

    notifyError('Something went wrong')

    expect(showSpy).toHaveBeenCalledWith({
      color: 'red',
      message: 'Something went wrong',
      autoClose: 5000,
    })
    await expect.element(page.getByText('Something went wrong')).toBeVisible()
  })
})
