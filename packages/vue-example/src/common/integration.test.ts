import {effectScope} from 'vue'
import {assert, describe, it} from 'vitest'
import type {PresentationContainer} from '@clean-architecture-playground/core'
import {useIntegration} from './integration'

interface StubPresentation<T> extends PresentationContainer<T> {
  emit: (nextValue: T) => void
  subscriberCount: () => number
}

const makeStubPresentation = <T, >(initial: T): StubPresentation<T> => {
  let value = initial
  const subscribers = new Set<(presentation: T, previous: T) => void>()

  return {
    get: ((selector?: (presentation: T, ...args: unknown[]) => unknown, ...args: unknown[]) =>
      selector ? selector(value, ...args) : value) as PresentationContainer<T>['get'],
    subscribe: (subscriber) => {
      subscribers.add(subscriber)
      return () => {
        subscribers.delete(subscriber)
      }
    },
    unsubscribe: (subscriber) => {
      subscribers.delete(subscriber)
    },
    emit: (nextValue) => {
      const previous = value
      value = nextValue
      subscribers.forEach((subscriber) => subscriber(value, previous))
    },
    subscriberCount: () => subscribers.size,
  }
}

describe('useIntegration', () => {
  it('initializes controller on setup, emits presented updates, unsubscribes and disposes on cleanup', () => {
    const presentation = makeStubPresentation({count: 1})
    let initializedWith: string | undefined
    let disposedWithSubscribers: number | undefined

    const makeIntegration = (initialArg: string) => ({
      presentation,
      present: ({count}: {count: number}) => ({label: `Count: ${count}`}),
      controller: {
        initialize: () => {
          initializedWith = initialArg
        },
      },
      dispose: () => {
        disposedWithSubscribers = presentation.subscriberCount()
      },
    })

    const scope = effectScope()
    const result = scope.run(() => useIntegration(makeIntegration, 'order-1'))!

    assert.equal(initializedWith, 'order-1')
    assert.equal(presentation.subscriberCount(), 1)
    assert.deepEqual(result.viewModel.value, {label: 'Count: 1'})

    presentation.emit({count: 2})
    assert.deepEqual(result.viewModel.value, {label: 'Count: 2'})

    assert.isUndefined(disposedWithSubscribers)
    scope.stop()
    assert.equal(presentation.subscriberCount(), 0)
    assert.equal(disposedWithSubscribers, 0)

    presentation.emit({count: 3})
    assert.deepEqual(result.viewModel.value, {label: 'Count: 2'})
  })

  it('uses identity presentation and no-op dispose when omitted', () => {
    const presentation = makeStubPresentation({count: 5})
    let initialized = false

    const makeIntegration = () => ({
      presentation,
      controller: {
        initialize: () => {
          initialized = true
        },
      },
    })

    const scope = effectScope()
    const result = scope.run(() => useIntegration(makeIntegration))!

    assert.isTrue(initialized)
    assert.deepEqual(result.viewModel.value, {count: 5})

    presentation.emit({count: 6})
    assert.deepEqual(result.viewModel.value, {count: 6})

    scope.stop()
    assert.equal(presentation.subscriberCount(), 0)
  })
})
