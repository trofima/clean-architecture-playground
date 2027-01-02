import {act, cleanup, fireEvent, render, renderHook} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {PresentationContainer} from '@clean-architecture-playground/core'
import {useIntegration} from './integration'

describe('useIntegration', () => {
  afterEach(() => cleanup())

  it('initializes controller on mount, emits presented updates, binds controller, unsubscribes and disposes on unmount', () => {
    const {presentation, subscribe, unsubscribe, emit} = makePresentation({count: 1})
    const initialize = vi.fn()
    const increment = vi.fn()
    const dispose = vi.fn()
    const makeIntegration = vi.fn((_orderId: string) => ({
      presentation,
      present: ({count}: {count: number}) => ({label: `Count: ${count}`}),
      controller: {initialize, increment},
      dispose,
    }))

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

    assert.deepEqual(makeIntegration.mock.calls, [['order-1']])
    assert.equal(initialize.mock.calls.length, 1)
    assert.equal(subscribe.mock.calls.length, 1)
    assert.equal(getByTestId('label').textContent, 'Count: 1')

    fireEvent.click(getByTestId('action'))
    assert.equal(increment.mock.calls.length, 1)

    emit({count: 2})
    assert.equal(getByTestId('label').textContent, 'Count: 2')

    assert.equal(unsubscribe.mock.calls.length, 0)
    assert.equal(dispose.mock.calls.length, 0)
    unmount()
    assert.equal(unsubscribe.mock.calls.length, 1)
    assert.equal(dispose.mock.calls.length, 1)
    assert.isBelow(unsubscribe.mock.invocationCallOrder[0]!, dispose.mock.invocationCallOrder[0]!)
  })

  it('falls back to identity presentation and no-op dispose when omitted', () => {
    const {presentation, unsubscribe, emit} = makePresentation({count: 10})
    const initialize = vi.fn()
    const makeIntegration = () => ({presentation, controller: {initialize}})

    const TestComponent = () => {
      const {viewModel} = useIntegration(makeIntegration)
      if (!viewModel) return null
      return <span data-testid="count">{(viewModel as {count: number}).count}</span>
    }

    const {getByTestId, unmount} = render(<TestComponent />)
    assert.equal(initialize.mock.calls.length, 1)
    assert.equal(getByTestId('count').textContent, '10')

    emit({count: 20})
    assert.equal(getByTestId('count').textContent, '20')

    unmount()
    assert.equal(unsubscribe.mock.calls.length, 1)
  })

  it('keeps the identity of the view model parts that did not change', () => {
    const {presentation, emit} = makePresentation({name: 'A', address: 'B'})
    const makeIntegration = () => ({
      presentation,
      present: ({name, address}: {name: string, address: string}) => ({heading: {name}, field: {address}}),
      controller: {initialize: vi.fn()},
    })

    const {result} = renderHook(() => useIntegration(makeIntegration))
    const initial = result.current.viewModel

    emit({name: 'A', address: 'BC'})
    assert.deepEqual(result.current.viewModel, {heading: {name: 'A'}, field: {address: 'BC'}})
    assert.strictEqual(result.current.viewModel?.heading, initial?.heading)
    assert.notStrictEqual(result.current.viewModel?.field, initial?.field)
  })
})

const makePresentation = <T, >(initial: T) => {
  const unsubscribe = vi.fn()
  const presentation = {
    get: vi.fn(() => initial),
    subscribe: vi.fn((_subscriber: (presentation: T, previous: T) => void) => unsubscribe),
    unsubscribe: vi.fn(),
  }
  const emit = (next: T) => act(() => presentation.subscribe.mock.lastCall?.[0](next, initial))
  return {presentation: presentation as PresentationContainer<T>, subscribe: presentation.subscribe, unsubscribe, emit}
}
