import type {Navigator} from '@clean-architecture-playground/core'
import type {AnyRouter} from '@tanstack/react-router'

const IN_APP_STATE = 'inApp'

type HistoryStateWithFlag = Record<string, unknown> & {[IN_APP_STATE]?: boolean}

// Core is told when navigating fails, to tell the user: navigation rejects with why it failed.
// A navigation cancelled by a leave guard is not a failure.
export class ReactNavigator implements Navigator {
  readonly #router: AnyRouter

  constructor(router: AnyRouter) {
    this.#router = router
  }

  async openOrder(id: string) {
    await this.#router.navigate({
      to: '/orders/$id',
      params: {id},
      state: {[IN_APP_STATE]: true} as never,
    })
  }

  async close() {
    const state = this.#router.state.location.state as unknown as HistoryStateWithFlag | undefined
    if (state?.[IN_APP_STATE]) await this.#goBack()
    else await this.#router.navigate({to: '/', replace: true})
  }

  // Going back has no outcome of its own: it comes as the router's onResolved, as the router handles the popstate
  #goBack() {
    const resolved = new Promise<void>((resolve) => {
      const unsubscribe = this.#router.subscribe('onResolved', () => {
        unsubscribe()
        resolve()
      })
    })
    this.#router.history.back()
    return resolved
  }
}
