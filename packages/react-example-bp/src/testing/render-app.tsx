import {notifications} from '@mantine/notifications'
import {createMemoryHistory} from '@tanstack/react-router'
import {render} from 'vitest-browser-react'
import {App} from '@/App'
import {makeQueryClient} from '@/query-client'
import {makeAppRouter} from '@/router'
import {useConfirmationStore} from '@/shared/confirmation-store'

// The whole app at the given URLs (the last one open), against the mocked backend
export const renderApp = async (...initialEntries: string[]) => {
  notifications.clean()
  useConfirmationStore.setState({pending: undefined})
  const router = makeAppRouter(createMemoryHistory({initialEntries: initialEntries.length ? initialEntries : ['/']}))
  const queryClient = makeQueryClient()
  const screen = await render(<App router={router} queryClient={queryClient} />)
  return {router, queryClient, screen}
}
