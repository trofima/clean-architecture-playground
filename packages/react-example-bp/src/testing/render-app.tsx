import {MantineProvider} from '@mantine/core'
import {Notifications, notifications} from '@mantine/notifications'
import {RouterProvider, createMemoryHistory} from '@tanstack/react-router'
import {render} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {onTestFinished} from 'vitest'
import {QueryClientProvider} from '@tanstack/react-query'
import {ConfirmationDialog} from '@/shared/ConfirmationDialog'
import {makeQueryClient} from '@/query-client'
import {makeAppRouter} from '@/router'
import {useConfirmationStore} from '@/shared/confirmation-store'

// Real routes with an isolated history, query cache and Mantine portals for each test.
export const renderApp = (path = '/') => {
  notifications.clean()
  useConfirmationStore.setState({pending: undefined})
  const router = makeAppRouter(createMemoryHistory({initialEntries: [path]}))
  const queryClient = makeQueryClient()
  const user = userEvent.setup()
  render(
    <MantineProvider env="test">
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <ConfirmationDialog />
        <Notifications />
      </QueryClientProvider>
    </MantineProvider>,
  )
  onTestFinished(() => queryClient.clear())
  return {router, queryClient, user}
}
