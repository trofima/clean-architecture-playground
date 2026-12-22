import {beforeEach, describe, expect, it} from 'vitest'
import {confirm, useConfirmationStore} from './confirmation-store'

const answer = (confirmed: boolean) => useConfirmationStore.getState().pending?.resolve(confirmed)

describe('confirm', () => {
  beforeEach(() => {
    useConfirmationStore.setState({pending: undefined})
  })

  it('asks the user and resolves with the answer, then asks nothing', async () => {
    const confirmed = confirm('Are you sure?', {type: 'danger'})
    expect(useConfirmationStore.getState().pending).toMatchObject({message: 'Are you sure?', type: 'danger'})

    answer(true)

    await expect(confirmed).resolves.toBe(true)
    expect(useConfirmationStore.getState().pending).toBeUndefined()
  })

  it('resolves false when the user declines', async () => {
    const confirmed = confirm('Leave?', {type: 'warning'})

    answer(false)

    await expect(confirmed).resolves.toBe(false)
  })

  it('declines the question still open when a new one is asked', async () => {
    const first = confirm('First?', {type: 'warning'})
    const second = confirm('Second?', {type: 'danger'})

    await expect(first).resolves.toBe(false)
    expect(useConfirmationStore.getState().pending?.message).toBe('Second?')
    answer(true)
    await expect(second).resolves.toBe(true)
  })
})
