import {beforeEach, describe, expect, it} from 'vitest'
import {useUiStore} from './confirmation-store'

describe('useUiStore', () => {
  beforeEach(() => {
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  it('asks for confirmation and resolves true on confirm and false on cancel', async () => {
    const first = useUiStore.getState().ask({
      title: 'Remove order?',
      message: 'Are you sure?',
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    expect(useUiStore.getState().pending?.title).toBe('Remove order?')

    useUiStore.getState().answer(true)
    expect(useUiStore.getState().pending).toBeUndefined()
    await expect(first).resolves.toBe(true)

    const second = useUiStore.getState().ask({
      title: 'Discard changes?',
      message: 'Changes will be lost.',
      confirmLabel: 'Discard',
      tone: 'warning',
    })
    useUiStore.getState().answer(false)
    await expect(second).resolves.toBe(false)
  })

  it('cancels a previous pending confirmation when a new one is requested', async () => {
    const first = useUiStore.getState().ask({
      title: 'First',
      message: 'First message',
      confirmLabel: 'OK',
      tone: 'warning',
    })
    const second = useUiStore.getState().ask({
      title: 'Second',
      message: 'Second message',
      confirmLabel: 'OK',
      tone: 'danger',
    })

    await expect(first).resolves.toBe(false)
    expect(useUiStore.getState().pending?.title).toBe('Second')

    useUiStore.getState().answer(true)
    await expect(second).resolves.toBe(true)
  })

  it('ignores answer when nothing is pending', () => {
    expect(() => useUiStore.getState().answer(true)).not.toThrow()
    expect(useUiStore.getState().pending).toBeUndefined()
  })

  it('tracks removingIds without duplicates and removes only the specified id', () => {
    const store = useUiStore.getState()
    store.markRemoving('1')
    store.markRemoving('1')
    store.markRemoving('2')
    expect(useUiStore.getState().removingIds).toEqual(['1', '2'])

    store.unmarkRemoving('1')
    expect(useUiStore.getState().removingIds).toEqual(['2'])

    store.unmarkRemoving('999')
    expect(useUiStore.getState().removingIds).toEqual(['2'])
  })
})
