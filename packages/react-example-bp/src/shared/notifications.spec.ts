import {notifications} from '@mantine/notifications'
import {expect, it, vi} from 'vitest'
import {notifyError} from './notifications'

it('sends an auto-closing error notification to Mantine', () => {
  const show = vi.spyOn(notifications, 'show').mockReturnValue('id')
  notifyError('Something went wrong')
  expect(show).toHaveBeenCalledExactlyOnceWith({
    color: 'red',
    message: 'Something went wrong',
    autoClose: 5000,
  })
})
