import {createRouter, type RouterHistory} from '@tanstack/react-router'
import {routeTree} from './routeTree.gen'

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
