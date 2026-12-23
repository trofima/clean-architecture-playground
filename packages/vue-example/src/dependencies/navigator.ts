import type {Navigator} from '@clean-architecture-playground/core'
import {NavigationFailureType, isNavigationFailure, type NavigationFailure, type Router} from 'vue-router'

const IN_APP_STATE = 'inApp'

export class VueNavigator implements Navigator {
  readonly #router: Router

  constructor(router: Router) {
    this.#router = router
  }

  async openOrder(id: string) {
    const failure = await this.#router.push({
      name: 'order',
      params: {id},
      state: {[IN_APP_STATE]: true},
    })
    throwIfUnexpectedFailure(failure)
  }

  async close() {
    const state = this.#router.options.history.state as Record<string, unknown> | null
    const failure = state?.[IN_APP_STATE]
      ? await goBack(this.#router)
      : await this.#router.replace({name: 'order-list'})
    throwIfUnexpectedFailure(failure)
  }
}

// Unlike push and replace, router.back() reports its result through hooks.
const goBack = async (router: Router) => {
  const {promise, resolve, reject} = Promise.withResolvers<NavigationFailure | void>()
  const removeAfterEach = router.afterEach((_to, _from, failure) => resolve(failure))
  const removeOnError = router.onError(reject)

  try {
    router.back()
    return await promise
  } finally {
    removeAfterEach()
    removeOnError()
  }
}

const throwIfUnexpectedFailure = (failure: unknown) => {
  if (!failure) return
  if (
    isNavigationFailure(failure, NavigationFailureType.aborted) ||
    isNavigationFailure(failure, NavigationFailureType.duplicated)
  ) return
  throw failure instanceof Error ? failure : new Error(String(failure))
}
