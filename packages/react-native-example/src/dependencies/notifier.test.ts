import {assert, describe, it} from 'vitest'
import {PaperNotifier} from './notifier'

describe('PaperNotifier', () => {
  it('publishes and dismisses snackbar notifications', async () => {
    const notifier = new PaperNotifier()
    let updates = 0
    const unsubscribe = notifier.subscribeNotification(() => {
      updates += 1
    })

    await notifier.showNotification({type: 'error', message: 'Save failed'})
    assert.equal(notifier.getNotificationSnapshot()?.message, 'Save failed')
    assert.equal(updates, 1)

    notifier.dismissNotification()
    assert.isUndefined(notifier.getNotificationSnapshot())
    assert.equal(updates, 2)
    unsubscribe()
  })

  it('resolves confirmations and clears the pending dialog state', async () => {
    const notifier = new PaperNotifier()

    const decision = notifier.confirm('Remove order?', {type: 'danger'})
    const pending = notifier.getConfirmationSnapshot()
    assert.equal(pending?.message, 'Remove order?')
    assert.equal(pending?.type, 'danger')

    pending?.resolve(true)
    assert.isTrue(await decision)
    assert.isUndefined(notifier.getConfirmationSnapshot())
  })
})
