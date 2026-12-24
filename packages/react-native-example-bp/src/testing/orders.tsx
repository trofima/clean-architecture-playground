import type {ReactElement} from 'react'
import {render} from '@testing-library/react-native'
import {QueryClientProvider} from '@tanstack/react-query'
import {PaperProvider} from 'react-native-paper'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import type {Order, OrderSummary} from '@/orders/data-access/order'
import type {OrdersApiClient} from '@/orders/data-access/orders-api'
import {makeQueryClient, OrdersApiContext} from '@/orders/data-access/queries'
import {useUiStore} from '@/shared/confirmation-store'
import {ConfirmationDialogHost} from '@/shared/ConfirmationDialog'
import {ErrorSnackbarHost} from '@/shared/ErrorSnackbar'
import {appTheme} from '@/shared/theme'

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  usePreventRemove: jest.fn(() => jest.fn()),
}))

export const sampleOrder: Order = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  updatedDate: '2024-01-02T12:00:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Old Address',
  user: {id: 'u1', name: 'Alice', billingAddress: 'Billing Ave'},
}

export const sampleSummary: OrderSummary = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  userName: 'Alice',
}

const initialMetrics = {
  frame: {x: 0, y: 0, width: 390, height: 844},
  insets: {top: 0, left: 0, right: 0, bottom: 0},
}

let queryClient: ReturnType<typeof makeQueryClient>

beforeEach(() => {
  queryClient = makeQueryClient()
  jest.clearAllMocks()
  useUiStore.setState({pending: undefined, removingIds: [], snackbar: undefined})
})

afterEach(() => queryClient.clear())

export const setupOrders = () => {
  const api: jest.Mocked<OrdersApiClient> = {
    listOrders: jest.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
    getOrder: jest.fn().mockResolvedValue(sampleOrder),
    saveOrder: jest.fn(async (order: Order) => order),
    removeOrder: jest.fn().mockResolvedValue(undefined),
  }

  const renderScreen = (screen: ReactElement) => render(screen, {
    wrapper: ({children}) => (
      <SafeAreaProvider initialMetrics={initialMetrics}>
        <PaperProvider theme={appTheme} settings={{icon: () => null}}>
          <QueryClientProvider client={queryClient}>
            <OrdersApiContext.Provider value={api}>
              {children}
              <ConfirmationDialogHost />
              <ErrorSnackbarHost />
            </OrdersApiContext.Provider>
          </QueryClientProvider>
        </PaperProvider>
      </SafeAreaProvider>
    ),
  })

  return {api, renderScreen}
}
