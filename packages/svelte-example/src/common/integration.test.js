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
  test('initialize controller on subscribe, emit presented updates, unsubscribe and dispose on cleanup', () => {
    const presentation = makeStubPresentation({count: 1})
    let initializedWith
    let disposedWithSubscribers
    const makeIntegration = (initialArg) => ({
      presentation,
      present: ({count}) => ({label: `Count: ${count}`}),
      controller: {
        initialize: () => {
          initializedWith = initialArg
        },
      },
      dispose: () => {
        disposedWithSubscribers = presentation.subscriberCount()
      },
    })

    const {viewModel} = useIntegration(makeIntegration, 'order-1')
    const emitted = []

    const unsubscribe = viewModel.subscribe((value) => emitted.push(value))
    assert.equal(initializedWith, 'order-1')
    assert.equal(presentation.subscriberCount(), 1)
    assert.deepEqual(emitted, [{label: 'Count: 1'}])

    presentation.emit({count: 2})
    assert.deepEqual(emitted, [{label: 'Count: 1'}, {label: 'Count: 2'}])

    assert.isUndefined(disposedWithSubscribers)
    unsubscribe()
    assert.equal(presentation.subscriberCount(), 0)
    assert.equal(disposedWithSubscribers, 0)

    presentation.emit({count: 3})
    assert.deepEqual(emitted, [{label: 'Count: 1'}, {label: 'Count: 2'}])
  })
})
