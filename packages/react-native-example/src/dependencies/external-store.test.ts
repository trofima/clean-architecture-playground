import {act, renderHook} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {ExternalStore, useSnapshot} from './external-store'

class Counter extends ExternalStore<number> {
  increment() {
    this.set(this.getSnapshot() + 1)
  }
}

describe('ExternalStore', () => {
  it('starts with the given snapshot', () => {
    expect(new Counter(5).getSnapshot()).toBe(5)
  })

  it('tells subscribers about every change, until they unsubscribe', () => {
    const counter = new Counter(0)
    let updates = 0
    const unsubscribe = counter.subscribe(() => {
      updates += 1
    })

    counter.increment()
    expect(counter.getSnapshot()).toBe(1)
    expect(updates).toBe(1)

    unsubscribe()
    counter.increment()
    expect(counter.getSnapshot()).toBe(2)
    expect(updates).toBe(1)
  })

  it('gives a component the current snapshot, and the new one after every change', () => {
    const counter = new Counter(0)
    const {result} = renderHook(() => useSnapshot(counter))
    expect(result.current).toBe(0)

    act(() => counter.increment())

    expect(result.current).toBe(1)
  })
})
