import './app.css'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
import {appNavigator} from './dependencies/navigator.js'
import {App} from './App.jsx'

const orderManagement = makeOrderManagement({
  orderStore,
  userStore,
  notifier,
  navigator: appNavigator,
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App orderManagement={orderManagement} />
  </StrictMode>,
)
