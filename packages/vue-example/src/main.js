import './app.css'
import {createApp} from 'vue'
import {OrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {appNavigator} from './dependencies/navigator.js'
import App from './App.vue'

const orderManagement = OrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator: appNavigator,
})

createApp(App, {orderManagement}).mount('#app')
