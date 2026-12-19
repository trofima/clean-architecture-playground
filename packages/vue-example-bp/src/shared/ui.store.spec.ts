import {createPinia, setActivePinia} from 'pinia'
import {beforeEach, describe, expect, it} from 'vitest'
import {useUiStore} from './ui.store'

describe('useUiStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('asks for confirmation and resolves true on confirm and false on cancel', async () => {
    const store = useUiStore()
    const first = store.ask({
      title: 'Remove order?',
      message: 'Are you sure?',
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    expect(store.pending?.title).toBe('Remove order?')

    store.answer(true)
    expect(store.pending).toBeUndefined()
    await expect(first).resolves.toBe(true)

    const second = store.ask({
      title: 'Discard changes?',
      message: 'Changes will be lost.',
      confirmLabel: 'Discard',
      tone: 'warning',
    })
    store.answer(false)
    await expect(second).resolves.toBe(false)
  })

  it('cancels a previous pending confirmation when a new one is requested', async () => {
    const store = useUiStore()
    const first = store.ask({
      title: 'First',
      message: 'First message',
      confirmLabel: 'OK',
      tone: 'warning',
    })
    const second = store.ask({
      title: 'Second',
      message: 'Second message',
      confirmLabel: 'OK',
      tone: 'danger',
    })

    await expect(first).resolves.toBe(false)
    expect(store.pending?.title).toBe('Second')

    store.answer(true)
    await expect(second).resolves.toBe(true)
  })

  it('ignores answer when nothing is pending', () => {
    const store = useUiStore()
    expect(() => store.answer(true)).not.toThrow()
    expect(store.pending).toBeUndefined()
  })

  it('tracks removingIds without duplicates and reports isRemoving accurately', () => {
    const store = useUiStore()
    store.markRemoving('1')
    store.markRemoving('1')
    store.markRemoving('2')

    expect(store.removingIds).toEqual(['1', '2'])
    expect(store.isRemoving('1')).toBe(true)
    expect(store.isRemoving('2')).toBe(true)
    expect(store.isRemoving('3')).toBe(false)

    store.unmarkRemoving('1')
    expect(store.removingIds).toEqual(['2'])
    expect(store.isRemoving('1')).toBe(false)

    store.unmarkRemoving('999')
    expect(store.removingIds).toEqual(['2'])
  })
})
