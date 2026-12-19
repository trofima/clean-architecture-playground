import {cleanup, render, screen, waitFor} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {PresentationContainer} from '@clean-architecture-playground/core'
import {useIntegration} from './integration'

const makeContainer = <T, >(initial: T): {
  container: PresentationContainer<T>
  emit: (next: T) => void
} => {
  let current = initial
  const subscribers = new Set<(next: T, prev: T) => void>()
  return {
    container: {
      get: (() => current) as PresentationContainer<T>['get'],
      subscribe: (subscriber) => {
        subscribers.add(subscriber)
        return () => {
          subscribers.delete(subscriber)
        }
      },
      unsubscribe: (subscriber) => {
        subscribers.delete(subscriber)
      },
    },
    emit: (next) => {
      const prev = current
      current = next
      subscribers.forEach((subscriber) => subscriber(next, prev))
    },
  }
}

describe('useIntegration', () => {
  afterEach(() => cleanup())

  it('presents initial state, subscribes to updates, calls initialize, and disposes on unmount', async () => {
    const {container, emit} = makeContainer({count: 1})
    const initialize = vi.fn()
    const dispose = vi.fn()

    const Probe = () => {
      const {viewModel} = useIntegration(() => ({
        controller: {initialize},
        presentation: container,
        present: ({count}) => `count:${count}`,
        dispose,
      }))
      return <div>{viewModel ?? 'empty'}</div>
    }

    const {unmount} = render(<Probe />)
    assert.equal(screen.getByText('count:1').textContent, 'count:1')
    assert.equal(initialize.mock.calls.length, 1)

    emit({count: 2})
    await waitFor(() => {
      assert.equal(screen.getByText('count:2').textContent, 'count:2')
    })

    unmount()
    assert.equal(dispose.mock.calls.length, 1)
  })
})
