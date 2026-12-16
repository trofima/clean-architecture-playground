import './app.css'
import {OrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {appNavigator} from './dependencies/navigator.js'
import './app.js'

const orderManagement = OrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator: appNavigator,
})

const app = document.createElement('app-root')
app.orderManagement = orderManagement
document.getElementById('app').append(app)
