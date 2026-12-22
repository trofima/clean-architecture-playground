import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './app.css'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {makeQueryClient} from '@/query-client'
import {makeAppRouter} from '@/router'
import {App} from './App'

const router = makeAppRouter()
const queryClient = makeQueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={router} queryClient={queryClient} />
  </StrictMode>,
)
