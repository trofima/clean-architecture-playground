import '@awesome.me/webawesome/dist/styles/webawesome.css'
import './app.css'
import './common/web-awesome.js'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {AppNavigator} from './dependencies/navigator.js'
import {AppNotifier} from './dependencies/notifier.js'
import {AppPrompter} from './dependencies/prompter.js'
import {HttpOrderStore} from './dependencies/order-store.js'
import {HttpUserStore} from './dependencies/user-store.js'
import './app.js'

// fetch needs window as its `this`; /api is proxied to the dummy backend in development (see vite.config.js)
const fetch = window.fetch.bind(window)
const orderStore = new HttpOrderStore(fetch)
const userStore = new HttpUserStore(fetch)
const navigator = new AppNavigator(window.navigation)
const notifier = new AppNotifier(document.body)
const prompter = new AppPrompter(document.body)

const orderManagement = makeOrderManagement({
  orderStore,
  userStore,
  notifier,
  prompter,
  navigator,
})

const app = document.createElement('app-root')
app.orderManagement = orderManagement
app.navigator = navigator
document.getElementById('app').append(app)
