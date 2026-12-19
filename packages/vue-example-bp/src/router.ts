import {createMemoryHistory, createRouter, createWebHistory, type RouterHistory} from 'vue-router'

export const makeAppRouter = (history: RouterHistory = createWebHistory()) =>
  createRouter({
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

export {createMemoryHistory}
