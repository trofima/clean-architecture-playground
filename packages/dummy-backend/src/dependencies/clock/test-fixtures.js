export class ClockMock {
  #now = '2024-06-01T12:00:00.000Z'

  now = () => this.#now

  setNow = (now) => {
    this.#now = now
  }
}
