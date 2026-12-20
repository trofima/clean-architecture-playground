import type {ImperativeRouter} from 'expo-router'
import {NavigatorError, type Navigator} from '@clean-architecture-playground/core'

export type ExpoRouterLike = Pick<ImperativeRouter, 'push' | 'replace' | 'back' | 'canGoBack'>

// Core is told when navigating fails, to tell the user: navigation rejects with NavigatorError.
export class ExpoNavigator implements Navigator {
  readonly #router: ExpoRouterLike

  constructor(router: ExpoRouterLike) {
    this.#router = router
  }

  async openOrder(id: string) {
    try {
      this.#router.push({pathname: '/orders/[id]', params: {id}})
    } catch (error) {
      throw new NavigatorError('Navigation failed', {cause: error})
    }
  }

  async close() {
    try {
      if (this.#router.canGoBack()) {
        this.#router.back()
        return
      }
      this.#router.replace('/')
    } catch (error) {
      throw new NavigatorError('Navigation failed', {cause: error})
    }
  }
}
