import {assert, describe, it} from 'vitest'
import {VuePrompter} from './prompter'

describe('VuePrompter', () => {
  it('resolves confirmation promises and cancels superseded pending confirmations', async () => {
    const prompter = new VuePrompter()

    const first = prompter.confirm('Delete?', {type: 'danger'})
    assert.equal(prompter.pending.value?.message, 'Delete?')

    const second = prompter.confirm('Discard?', {type: 'warning'})
    assert.isFalse(await first)
    assert.equal(prompter.pending.value?.message, 'Discard?')

    prompter.pending.value?.resolve(true)
    assert.isTrue(await second)
    assert.isUndefined(prompter.pending.value)
  })
})
