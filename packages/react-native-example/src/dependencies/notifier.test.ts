import {describe, expect, it} from 'vitest'
import {PaperNotifier} from './notifier'

describe('PaperNotifier', () => {
  it('publishes and dismisses snackbar notifications', async () => {
    const notifier = new PaperNotifier()
    let updates = 0
    const unsubscribe = notifier.subscribe(() => {
      updates += 1
    })

    await notifier.showNotification({type: 'error', message: 'Save failed'})
    expect(notifier.getNotificationSnapshot()?.message).toBe('Save failed')
    expect(updates).toBe(1)

    notifier.dismissNotification()
    expect(notifier.getNotificationSnapshot()).toBeUndefined()
    expect(updates).toBe(2)
    unsubscribe()
  })

  it('resolves confirmations and clears the pending dialog state', async () => {
    const notifier = new PaperNotifier()
    let updates = 0
    const unsubscribe = notifier.subscribe(() => {
      updates += 1
    })

    const decision = notifier.confirm('Remove order?', {type: 'danger'})
    const pending = notifier.getConfirmationSnapshot()
    expect(pending?.message).toBe('Remove order?')
    expect(pending?.type).toBe('danger')
    expect(updates).toBe(1)

    pending?.resolve(true)
    await expect(decision).resolves.toBe(true)
    expect(notifier.getConfirmationSnapshot()).toBeUndefined()
    expect(updates).toBe(2)
    unsubscribe()
  })
})
