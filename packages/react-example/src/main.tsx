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
import {ReactPrompter} from '@/dependencies/prompter'
import {makeQueryClient} from '@/dependencies/query-client'
import {makeAppRouter} from '@/router'
import {App} from './App'

const router = makeAppRouter()
const notifier = new ReactNotifier()
const prompter = new ReactPrompter()
const navigator = new ReactNavigator(router)
const queryClient = makeQueryClient()

const orderManagement = makeOrderManagement({
  orderStore: new HttpOrderStore(queryClient),
  userStore: new HttpUserStore(queryClient),
  notifier,
  prompter,
  navigator,
})

const {orderList} = makeAppOrderList(orderManagement)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App dependencies={{orderManagement, orderList, prompter}} router={router} />
  </StrictMode>,
)
