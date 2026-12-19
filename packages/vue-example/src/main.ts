import './app.css'
import 'vue-sonner/style.css'
import {createApp} from 'vue'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {makeAppOrderList} from '@/common/app-dependencies'
import {HttpOrderStore} from '@/dependencies/http-order-store'
import {HttpUserStore} from '@/dependencies/http-user-store'
import {VueNavigator} from '@/dependencies/navigator'
import {VueNotifier} from '@/dependencies/notifier'
import {makeAppRouter} from '@/router'
import App from './App.vue'

const router = makeAppRouter()
const notifier = new VueNotifier()
const navigator = new VueNavigator(router)

const orderManagement = makeOrderManagement({
  orderStore: new HttpOrderStore(),
  userStore: new HttpUserStore(),
  notifier,
  navigator,
})

const {orderList} = makeAppOrderList(orderManagement)

createApp(App, {dependencies: {orderManagement, orderList, notifier}})
  .use(router)
  .mount('#app')
