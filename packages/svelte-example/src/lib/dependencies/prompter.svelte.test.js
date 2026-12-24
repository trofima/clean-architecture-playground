import {expect, suite, test} from 'vitest'
import {AppPrompter} from './prompter.svelte.js'

suite('app prompter', () => {
  test.each([true, false])('return the answer %s and clear the question', async (confirmed) => {
    const prompter = new AppPrompter()
    const answer = prompter.confirm('Remove?', {type: 'danger'})
    expect(prompter.confirmation).toEqual({message: 'Remove?', type: 'danger'})
    prompter.answer(confirmed)
    expect(await answer).toBe(confirmed)
    expect(prompter.confirmation).toBeUndefined()
  })

  test('decline an unanswered question when a new one replaces it', async () => {
    const prompter = new AppPrompter()
    const first = prompter.confirm('Remove?', {type: 'danger'})
    const second = prompter.confirm('Discard?', {type: 'warning'})
    expect(await first).toBe(false)
    expect(prompter.confirmation).toEqual({message: 'Discard?', type: 'warning'})
    prompter.answer(true)
    expect(await second).toBe(true)
  })
})
