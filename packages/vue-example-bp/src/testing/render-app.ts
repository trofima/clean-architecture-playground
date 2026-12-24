import {createPinia} from 'pinia'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {QueryClient, VueQueryPlugin} from '@tanstack/vue-query'
import {render} from 'vitest-browser-vue'
import App from '@/App.vue'
import {createMemoryHistory, makeAppRouter} from '@/router'
import {ORDERS_API} from '@/orders/data-access/queries'
import {makeOrdersApi} from './fixtures'

export const renderApp = async (overrides?: Parameters<typeof makeOrdersApi>[0], initialUrl = '/') => {
  const api = makeOrdersApi(overrides)
  const router = makeAppRouter(createMemoryHistory())
  await router.push(initialUrl)
  await router.isReady()
  const pinia = createPinia()
  const queryClient = new QueryClient({
    defaultOptions: {queries: {retry: false, refetchOnWindowFocus: false}},
  })
  const screen = await render(App, {
    global: {
      plugins: [[PrimeVue, {theme: {preset: Aura}}], ToastService, pinia, [VueQueryPlugin, {queryClient}], router],
      provide: {[ORDERS_API]: api},
    },
  })
  return {api, router, queryClient, screen}
}
