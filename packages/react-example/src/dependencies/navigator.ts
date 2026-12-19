import type {Navigator} from '@clean-architecture-playground/core'
import type {AnyRouter} from '@tanstack/react-router'

const IN_APP_STATE = 'inApp'

type HistoryStateWithFlag = Record<string, unknown> & {[IN_APP_STATE]?: boolean}

// Core is told when navigating fails, to tell the user: navigation rejects with why it failed.
// A navigation cancelled by a leave guard is not a failure.
export class ReactNavigator implements Navigator {
  readonly #getRouter: () => AnyRouter

  constructor(getRouter: () => AnyRouter) {
    this.#getRouter = getRouter
  }

  async openOrder(id: string) {
    const router = this.#getRouter()
    await router.navigate({
      to: '/orders/$id',
      params: {id},
      state: {[IN_APP_STATE]: true} as never,
    })
  }

  async close() {
    const router = this.#getRouter()
    const state = router.state.location.state as unknown as HistoryStateWithFlag | undefined
    if (state?.[IN_APP_STATE]) {
      await this.#goBack(router)
      return
    }
    await router.navigate({to: '/', replace: true})
  }

  #goBack(router: AnyRouter): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        unsubResolved()
        unsubLoad()
      }
      let settled = false
      const done = (error?: unknown) => {
        if (settled) return
        settled = true
        cleanup()
        if (error) reject(error)
        else resolve()
      }

      const unsubResolved = router.subscribe('onResolved', () => done())
      const unsubLoad = router.subscribe('onLoad', () => {
        if (router.state.status === 'idle') done()
      })

      try {
        router.history.back()
      } catch (error) {
        done(error)
        return
      }

      // If a blocker cancels back navigation synchronously or asynchronously, resolve cleanly
      queueMicrotask(() => {
        if (!settled && router.state.status === 'idle' && !router.state.isLoading)
          setTimeout(() => done(), 0)
      })
    })
  }
}
