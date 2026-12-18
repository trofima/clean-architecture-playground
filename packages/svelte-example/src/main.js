import './app.css'
import {mount} from 'svelte'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {appNavigator} from './dependencies/navigator.js'
import App from './App.svelte'

const orderManagement = makeOrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator: appNavigator,
})

mount(App, {
  target: document.getElementById('app'),
  props: {orderManagement},
})
