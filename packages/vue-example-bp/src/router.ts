import {notifyError} from '@/shared/notifications'
import {
  createMemoryHistory,
  createRouter,
  createWebHistory,
  isNavigationFailure,
  NavigationFailureType,
  type Router,
  type RouterHistory,
} from 'vue-router'

export const reportNavigationError = (error: unknown) => notifyError(error instanceof Error ? error.message : String(error))

export const closeOrder = async (router: Router) => {
  if (!router.options.history.state?.inApp)
    return router.replace({name: 'order-list'}).catch(reportNavigationError)

  // History navigation reports completion through hooks instead of a return value.
  const {promise, resolve, reject} = Promise.withResolvers<void>()
  const stopAfter = router.afterEach(() => resolve())
  const stopError = router.onError(reject)
  try {
    router.back()
    await promise
  } catch (error) {
    reportNavigationError(error)
  } finally {
    stopAfter()
    stopError()
  }
}

export const makeAppRouter = (history: RouterHistory = createWebHistory()) => {
  const router = createRouter({
    history,
    scrollBehavior(_to, _from, savedPosition) {
      return savedPosition ?? {top: 0}
    },
    routes: [
      {
        path: '/',
        name: 'order-list',
        component: () => import('./orders/order-list/OrderListPage.vue'),
      },
      {
        path: '/orders/:id',
        name: 'order',
        props: true,
        component: () => import('./orders/order-detail/OrderDetailPage.vue'),
      },
      {
        path: '/:pathMatch(.*)*',
        redirect: {name: 'order-list'},
      },
    ],
  })

  router.afterEach((_to, _from, failure) => {
    if (isNavigationFailure(failure, NavigationFailureType.cancelled)) reportNavigationError(failure)
  })
  return router
}

export {createMemoryHistory}
