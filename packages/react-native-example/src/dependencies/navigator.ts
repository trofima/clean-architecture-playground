import {NavigatorError, type Navigator} from '@clean-architecture-playground/core'

export interface ExpoRouterLike {
  push: (href: {pathname: '/orders/[id]', params: {id: string}}) => void
  replace: (href: '/') => void
  back: () => void
  canGoBack: () => boolean
}

// Core is told when navigating fails, to tell the user: navigation rejects with NavigatorError.
export class ExpoNavigator implements Navigator {
  readonly #getRouter: () => ExpoRouterLike

  constructor(getRouter: () => ExpoRouterLike) {
    this.#getRouter = getRouter
  }

  async openOrder(id: string) {
    try {
      this.#getRouter().push({pathname: '/orders/[id]', params: {id}})
    } catch (error) {
      throw new NavigatorError('Navigation failed', {cause: error})
    }
  }

  async close() {
    try {
      const router = this.#getRouter()
      if (router.canGoBack()) {
        router.back()
        return
      }
      router.replace('/')
    } catch (error) {
      throw new NavigatorError('Navigation failed', {cause: error})
    }
  }
}
