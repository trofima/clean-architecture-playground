import './app.css'
import {createApp} from 'vue'
import {createPinia} from 'pinia'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {QueryClient, VueQueryPlugin} from '@tanstack/vue-query'
import {makeAppRouter} from '@/router'
import App from './App.vue'

const router = makeAppRouter()
const pinia = createPinia()
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

createApp(App)
  .use(PrimeVue, {theme: {preset: Aura}})
  .use(ToastService)
  .use(pinia)
  .use(VueQueryPlugin, {queryClient})
  .use(router)
  .mount('#app')
