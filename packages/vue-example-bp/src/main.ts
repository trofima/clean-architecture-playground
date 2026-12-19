import './app.css'
import 'vue-sonner/style.css'
import {createApp} from 'vue'
import {createPinia} from 'pinia'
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
  .use(pinia)
  .use(VueQueryPlugin, {queryClient})
  .use(router)
  .mount('#app')
