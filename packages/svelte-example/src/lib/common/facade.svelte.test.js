import {flushSync} from 'svelte'
import {assert, suite, test, vi} from 'vitest'
import {connectFacade} from './facade.svelte.js'

suite('connect facade', () => {
  test('present the presentation at once, and initialize the facade once mounted', () => {
    const {facade, mount} = setUp({count: 1})

    const {connection} = mount()
    assert.deepEqual(connection.viewModel, {label: 'Count: 1'})
    assert.equal(facade.initialize.mock.calls.length, 0, 'not before mounting')

    flushSync()
    assert.equal(facade.initialize.mock.calls.length, 1)
  })

  test('present changes of the presentation as state', () => {
    const {facade, mount} = setUp({count: 1})
    const {connection} = mount()
    const labels = []
    const stopWatching = $effect.root(() => {
      $effect(() => {
        labels.push(connection.viewModel.label)
      })
    })
    flushSync()

    facade.emit({count: 2})
    flushSync()

    assert.deepEqual(labels, ['Count: 1', 'Count: 2'])
    stopWatching()
  })

  test('present a change made before mounting', () => {
    const {facade, mount} = setUp({count: 1})
    const {connection} = mount()

    facade.emit({count: 2})
    flushSync()

    assert.deepEqual(connection.viewModel, {label: 'Count: 2'})
  })

  test('unsubscribe, then dispose the facade once unmounted', () => {
    const {facade, mount} = setUp({count: 1})
    const {connection, unmount} = mount({dispose: true})
    flushSync()

    unmount()
    facade.emit({count: 2})

    assert.equal(facade.subscriberCount(), 0)
    assert.deepEqual(facade.dispose.mock.results.map(({value}) => value), [0], 'disposed with no subscribers left')
    assert.deepEqual(connection.viewModel, {label: 'Count: 1'})
  })

  test('leave a facade it does not own undisposed', () => {
    const {facade, mount} = setUp({count: 1})
    const {unmount} = mount()
    flushSync()

    unmount()

    assert.equal(facade.subscriberCount(), 0)
    assert.equal(facade.dispose.mock.calls.length, 0)
  })
})

const setUp = (initial) => {
  const facade = makeFacadeMock(initial)
  // Like a component: connected while it is initialized, its effects torn down when it is unmounted
  const mount = ({dispose = false} = {}) => {
    let connection
    const unmount = $effect.root(() => {
      connection = connectFacade({
        presentation: facade.presentation,
        present: ({count}) => ({label: `Count: ${count}`}),
        initialize: facade.initialize,
        dispose: dispose ? facade.dispose : undefined,
      })
    })
    return {connection, unmount}
  }
  return {facade, mount}
}

const makeFacadeMock = (initial) => {
  let value = initial
  const subscribers = new Set()

  return {
    presentation: {
      get: () => value,
      subscribe: (subscriber) => {
        subscribers.add(subscriber)
        return () => subscribers.delete(subscriber)
      },
    },
    initialize: vi.fn(),
    // Answers how many subscribers are left when it is disposed
    dispose: vi.fn(() => subscribers.size),
    emit: (next) => {
      value = next
      subscribers.forEach((subscriber) => subscriber(value))
    },
    subscriberCount: () => subscribers.size,
  }
}
