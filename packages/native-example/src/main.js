import '@awesome.me/webawesome/dist/styles/webawesome.css'
import './app.css'
import './common/web-awesome.js'
import {OrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {AppNavigator} from './dependencies/navigator.js'
import './app.js'

const navigator = new AppNavigator(window.navigation)

const orderManagement = OrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator,
})

const app = document.createElement('app-root')
app.orderManagement = orderManagement
app.navigator = navigator
document.getElementById('app').append(app)
