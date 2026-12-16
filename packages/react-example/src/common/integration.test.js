import 'global-jsdom/register'
import {createElement} from 'react'
import {act, cleanup, fireEvent, render} from '@testing-library/react'
import {assert} from 'chai'
import {useIntegration} from './integration.js'

const makeStubPresentation = (initial) => {
  let value = initial
  const subscribers = new Set()

  return {
    get: () => value,
    subscribe: (subscriber) => {
      subscribers.add(subscriber)
      return () => subscribers.delete(subscriber)
    },
    emit: (nextValue) => {
      value = nextValue
      subscribers.forEach((subscriber) => subscriber(value))
    },
    subscriberCount: () => subscribers.size,
  }
}

suite('useIntegration', () => {
  teardown(() => cleanup())

  test('initialize controller on mount, emit presented updates, bind controller, unsubscribe and dispose on unmount', () => {
    const presentation = makeStubPresentation({count: 1})
    let initializedWith
    let disposedWithSubscribers
    let actionCalled = false

    const makeIntegration = (initialArg) => ({
      presentation,
      present: ({count}) => ({label: `Count: ${count}`}),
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
      if (!viewModel) return null
      return createElement(
        'div',
        null,
        createElement('span', {'data-testid': 'label'}, viewModel.label),
        createElement('button', {'data-testid': 'action', onClick: controller.increment}),
      )
    }

    const {getByTestId, unmount} = render(createElement(TestComponent))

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
})
