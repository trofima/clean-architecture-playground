import {act, cleanup, fireEvent, render} from '@testing-library/react'
import {afterEach, assert, describe, it} from 'vitest'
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
  afterEach(() => cleanup())

  it('initializes controller on mount, emits presented updates, binds controller, unsubscribes and disposes on unmount', () => {
    const presentation = makeStubPresentation({count: 1})
    let initializedWith: string | undefined
    let disposedWithSubscribers: number | undefined
    let actionCalled = false

    const makeIntegration = (initialArg: string) => ({
      presentation,
      present: ({count}: {count: number}) => ({label: `Count: ${count}`}),
      controller: {
        initialize: () => {
          initializedWith = initialArg
        },
        increment: () => {
          actionCalled = true
          presentation.emit({count: 2})
        },
      },
      dispose: () => {
        disposedWithSubscribers = presentation.subscriberCount()
      },
    })

    const TestComponent = () => {
      const {viewModel, controller} = useIntegration(makeIntegration, 'order-1')
      if (!viewModel || !controller) return null
      return (
        <div>
          <span data-testid="label">{viewModel.label}</span>
          <button type="button" data-testid="action" onClick={controller.increment}>Increment</button>
        </div>
      )
    }

    const {getByTestId, unmount} = render(<TestComponent />)

    assert.equal(initializedWith, 'order-1')
    assert.equal(presentation.subscriberCount(), 1)
    assert.equal(getByTestId('label').textContent, 'Count: 1')

    fireEvent.click(getByTestId('action'))
    assert.equal(actionCalled, true)
    assert.equal(getByTestId('label').textContent, 'Count: 2')

    act(() => presentation.emit({count: 3}))
    assert.equal(getByTestId('label').textContent, 'Count: 3')

    assert.isUndefined(disposedWithSubscribers)
    unmount()
    assert.equal(presentation.subscriberCount(), 0)
    assert.equal(disposedWithSubscribers, 0)
  })

  it('falls back to identity presentation and no-op dispose when omitted', () => {
    const presentation = makeStubPresentation({count: 10})
    let initialized = false

    const makeIntegration = () => ({
      presentation,
      controller: {
        initialize: () => {
          initialized = true
        },
      },
    })

    const TestComponent = () => {
      const {viewModel} = useIntegration(makeIntegration)
      if (!viewModel) return null
      return <span data-testid="count">{(viewModel as {count: number}).count}</span>
    }

    const {getByTestId, unmount} = render(<TestComponent />)
    assert.isTrue(initialized)
    assert.equal(getByTestId('count').textContent, '10')

    act(() => presentation.emit({count: 20}))
    assert.equal(getByTestId('count').textContent, '20')

    unmount()
    assert.equal(presentation.subscriberCount(), 0)
  })
})
