import {afterEach, beforeEach, expect, suite, test, vi} from 'vitest'
import {AppNotifier} from './notifier.svelte.js'

suite('app notifier', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  test('publish the message and type without waiting for dismissal', async () => {
    const notifier = new AppNotifier()
    const error = {type: 'error', message: 'Order "5" is not found'}
    await notifier.notify(error)
    expect(notifier.notifications).toMatchObject([error])
  })

  test('dismiss only the selected notification', async () => {
    const notifier = new AppNotifier()
    await notifier.notify({type: 'error', message: 'First'})
    await notifier.notify({type: 'error', message: 'Second'})
    notifier.dismiss(notifier.notifications[0].id)
    expect(notifier.notifications).toMatchObject([{message: 'Second'}])
  })

  test('expire notifications after their display time', async () => {
    const notifier = new AppNotifier({displayTime: 50})
    await notifier.notify({type: 'error', message: 'Failed'})
    vi.advanceTimersByTime(49)
    expect(notifier.notifications).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(notifier.notifications).toHaveLength(0)
  })
})
