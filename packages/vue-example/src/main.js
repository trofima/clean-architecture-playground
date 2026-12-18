import './app.css'
import {createApp} from 'vue'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {appNavigator} from './dependencies/navigator.js'
import App from './App.vue'

const orderManagement = makeOrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator: appNavigator,
})

createApp(App, {orderManagement}).mount('#app')
