import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './app.css'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {makeAppOrderList} from '@/common/app-context'
import {HttpOrderStore} from '@/dependencies/http-order-store'
import {HttpUserStore} from '@/dependencies/http-user-store'
import {ReactNavigator} from '@/dependencies/navigator'
import {ReactNotifier} from '@/dependencies/notifier'
import {makeAppRouter} from '@/router'
import {App} from './App'

const router = makeAppRouter()
const notifier = new ReactNotifier()
const navigator = new ReactNavigator(() => router)

const orderManagement = makeOrderManagement({
  orderStore: new HttpOrderStore(),
  userStore: new HttpUserStore(),
  notifier,
  navigator,
})

const {orderList} = makeAppOrderList(orderManagement)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App dependencies={{orderManagement, orderList, notifier}} router={router} />
  </StrictMode>,
)
