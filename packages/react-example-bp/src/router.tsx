import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router'

const rootRoute = createRootRoute({
  component: Outlet,
})

const orderListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: lazyRouteComponent(() => import('./orders/order-list/OrderListPage'), 'OrderListPage'),
})

const orderDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/orders/$id',
  component: lazyRouteComponent(() => import('./orders/order-detail/OrderDetailPage'), 'OrderDetailPage'),
})

const fallbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '$',
  beforeLoad: () => {
    throw redirect({to: '/', replace: true})
  },
})

const routeTree = rootRoute.addChildren([orderListRoute, orderDetailRoute, fallbackRoute])

export const makeAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    history,
    scrollRestoration: true,
  })

export type AppRouter = ReturnType<typeof makeAppRouter>

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}
