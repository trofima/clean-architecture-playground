import type {Navigator} from '@clean-architecture-playground/core'
import {NavigationFailureType, isNavigationFailure, type Router} from 'vue-router'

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
    if (state?.[IN_APP_STATE]) {
      await this.#goBack()
      return
    }
    const failure = await this.#router.replace({name: 'order-list'})
    throwIfUnexpectedFailure(failure)
  }

  #goBack(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let settled = false
      const finish = (error?: unknown) => {
        if (settled) return
        settled = true
        removeAfterEach()
        removeOnError()
        if (error) reject(error)
        else resolve()
      }

      const removeAfterEach = this.#router.afterEach((_to, _from, failure) => {
        try {
          throwIfUnexpectedFailure(failure)
          finish()
        } catch (error) {
          finish(error)
        }
      })

      const removeOnError = this.#router.onError((error) => finish(error))

      this.#router.back()
    })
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
