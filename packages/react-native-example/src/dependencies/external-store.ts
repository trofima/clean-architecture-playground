import {useSyncExternalStore} from 'react'

type Subscriber = () => void

// A value React reads with useSnapshot: subclasses change it with `set`, which tells the subscribers
export class ExternalStore<Snapshot> {
  #snapshot: Snapshot
  readonly #subscribers = new Set<Subscriber>()

  constructor(snapshot: Snapshot) {
    this.#snapshot = snapshot
  }

  subscribe = (subscriber: Subscriber) => {
    this.#subscribers.add(subscriber)
    return () => {
      this.#subscribers.delete(subscriber)
    }
  }

  getSnapshot = () => this.#snapshot

  protected set(snapshot: Snapshot) {
    this.#snapshot = snapshot
    this.#subscribers.forEach((subscriber) => subscriber())
  }
}

// Rerenders the component whenever the store's snapshot changes
export const useSnapshot = <Snapshot>(store: ExternalStore<Snapshot>) =>
  useSyncExternalStore(store.subscribe, store.getSnapshot)
