import {assert} from 'chai'
import {makeDummyBackend} from './app.js'
import {OrderStoreMock} from './dependencies/order-store/test-fixtures.js'
import {UserStoreMock} from './dependencies/user-store/test-fixtures.js'
import {ClockMock} from './dependencies/clock/test-fixtures.js'
import {PresenterMock} from './dependencies/presenter/test-fixtures.js'

export const setupBackend = () => {
  const orderStore = new OrderStoreMock()
  const userStore = new UserStoreMock()
  const clock = new ClockMock()
  const presenter = new PresenterMock()
  const backend = makeDummyBackend({orderStore, userStore, clock, presenter})
  return {backend, orderStore, userStore, clock, presenter}
}

// The use case presented this outcome once, and nothing else
export const assertPresented = (presenter, outcome, ...data) => {
  const presented = Object.entries(presenter).filter(([, spy]) => spy.called).map(([name, spy]) => [name, spy.calls])
  assert.deepEqual(presented, [[outcome, [data]]])
}
