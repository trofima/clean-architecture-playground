import {describe, expect, it} from 'vitest'
import {PaperNotifier} from './notifier'

describe('PaperNotifier', () => {
  it('publishes and dismisses snackbar notifications', async () => {
    const notifier = new PaperNotifier()
    let updates = 0
    const unsubscribe = notifier.subscribe(() => {
      updates += 1
    })

    await notifier.notify({type: 'error', message: 'Save failed'})
    expect(notifier.getSnapshot()?.message).toBe('Save failed')
    expect(updates).toBe(1)

    notifier.dismiss()
    expect(notifier.getSnapshot()).toBeUndefined()
    expect(updates).toBe(2)
    unsubscribe()
  })
})
