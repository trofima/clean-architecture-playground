import './app.css'
import {createApp} from 'vue'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {makeAppOrderList} from '@/common/app-dependencies'
import {HttpOrderStore} from '@/dependencies/http-order-store'
import {HttpUserStore} from '@/dependencies/http-user-store'
import {VueNavigator} from '@/dependencies/navigator'
import {VueNotifier} from '@/dependencies/notifier'
import {VuePrompter} from '@/dependencies/prompter'
import {makeAppRouter} from '@/router'
import App from './App.vue'

const router = makeAppRouter()
const notifier = new VueNotifier()
const prompter = new VuePrompter()
const navigator = new VueNavigator(router)

const orderManagement = makeOrderManagement({
  orderStore: new HttpOrderStore(),
  userStore: new HttpUserStore(),
  notifier,
  prompter,
  navigator,
})

const {orderList} = makeAppOrderList(orderManagement)

createApp(App, {dependencies: {orderManagement, orderList, prompter}})
  .use(PrimeVue, {theme: {preset: Aura}})
  .use(ToastService)
  .use(router)
  .mount('#app')
