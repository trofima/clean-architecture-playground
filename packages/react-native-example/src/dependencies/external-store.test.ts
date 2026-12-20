import {describe, expect, it} from 'vitest'
import {ExternalStore} from './external-store'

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
})
