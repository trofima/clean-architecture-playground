import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './app.css'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {makeAppRouter} from '@/router'
import {App, makeQueryClient} from './App'

const router = makeAppRouter()
const queryClient = makeQueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={router} queryClient={queryClient} />
  </StrictMode>,
)
