import {describe, expect, it} from 'vitest'
import {PaperPrompter} from './prompter'

describe('PaperPrompter', () => {
  it('resolves confirmations and clears the pending dialog state', async () => {
    const prompter = new PaperPrompter()
    let updates = 0
    const unsubscribe = prompter.subscribe(() => {
      updates += 1
    })

    const decision = prompter.confirm('Remove order?', {type: 'danger'})
    const pending = prompter.getSnapshot()
    expect(pending?.message).toBe('Remove order?')
    expect(pending?.type).toBe('danger')
    expect(updates).toBe(1)

    pending?.resolve(true)
    await expect(decision).resolves.toBe(true)
    expect(prompter.getSnapshot()).toBeUndefined()
    expect(updates).toBe(2)
    unsubscribe()
  })
})
