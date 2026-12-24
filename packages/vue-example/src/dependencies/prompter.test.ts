import {describe, expect, it} from 'vitest'
import {VuePrompter} from './prompter'

describe('VuePrompter', () => {
  it('resolves confirmation promises and cancels superseded pending confirmations', async () => {
    const prompter = new VuePrompter()

    const first = prompter.confirm('Delete?', {type: 'danger'})
    expect(prompter.pending.value?.message).toBe('Delete?')

    const second = prompter.confirm('Discard?', {type: 'warning'})
    expect(await first).toBe(false)
    expect(prompter.pending.value?.message).toBe('Discard?')

    prompter.pending.value?.resolve(true)
    expect(await second).toBe(true)
    expect(prompter.pending.value).toBeUndefined()
  })
})
