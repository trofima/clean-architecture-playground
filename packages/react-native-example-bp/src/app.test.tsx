import {useState} from 'react'
import {QueryClientProvider} from '@tanstack/react-query'
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import {PaperProvider} from 'react-native-paper'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {Order, OrderSummary} from '@/orders/data-access/order'
import type {OrdersApiClient} from '@/orders/data-access/orders-api'
import {makeQueryClient, OrdersApiContext} from '@/orders/data-access/queries'
import {OrderDetailScreen} from '@/orders/order-detail/OrderDetailScreen'
import {OrderListScreen} from '@/orders/order-list/OrderListScreen'
import {useUiStore} from '@/shared/confirmation-store'
import {ConfirmationDialogHost} from '@/shared/ConfirmationDialog'
import {ErrorSnackbarHost} from '@/shared/ErrorSnackbar'
import {appTheme} from '@/shared/theme'

type RouteState = {name: 'list'} | {name: 'detail', id: string}

const routeHandlers = {
  setRoute: (_next: RouteState) => {},
  current: {name: 'list'} as RouteState,
}

vi.mock('expo-router', () => ({
  router: {
    push: ({params}: {params: {id: string}}) => {
      routeHandlers.setRoute({name: 'detail', id: params.id})
    },
    back: () => {
      routeHandlers.setRoute({name: 'list'})
    },
    replace: () => {
      routeHandlers.setRoute({name: 'list'})
    },
    canGoBack: () => true,
  },
  usePreventRemove: () => () => {},
}))

const sampleOrder: Order = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  updatedDate: '2024-01-02T12:00:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Old Address',
  user: {id: 'u1', name: 'Alice', billingAddress: 'Billing Ave'},
}

const sampleSummary: OrderSummary = {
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

const TestApp = ({api, initialRoute = {name: 'list'}}: {api: OrdersApiClient, initialRoute?: RouteState}) => {
  const [queryClient] = useState(makeQueryClient)
  const [route, setRoute] = useState<RouteState>(initialRoute)
  routeHandlers.setRoute = setRoute
  routeHandlers.current = route

  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <PaperProvider theme={appTheme} settings={{icon: () => null}}>
        <QueryClientProvider client={queryClient}>
          <OrdersApiContext.Provider value={api}>
            {route.name === 'list' ? <OrderListScreen /> : <OrderDetailScreen id={route.id} />}
            <ConfirmationDialogHost />
            <ErrorSnackbarHost />
          </OrdersApiContext.Provider>
        </QueryClientProvider>
      </PaperProvider>
    </SafeAreaProvider>
  )
}

describe('React Native Example BP app flows', () => {
  afterEach(() => {
    cleanup()
    useUiStore.setState({pending: undefined, removingIds: [], snackbar: undefined})
  })

  it('lists orders, validates and saves an edited order, and updates the list cache without reloading', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn().mockImplementation(async (order: Order) => order),
      removeOrder: vi.fn().mockResolvedValue(undefined),
    }

    render(<TestApp api={api} />)

    await screen.findByText('Alice')
    fireEvent.click(screen.getByText('Alice'))

    const address = await screen.findByLabelText('Shipping Address')
    assert.equal((address as HTMLInputElement).value, 'Old Address')

    fireEvent.change(address, {target: {value: '   '}})
    await screen.findByText('Shipping address is required')

    fireEvent.change(address, {target: {value: 'New Address'}})
    fireEvent.click(screen.getByText('paid'))

    const saveButton = await screen.findByRole('button', {name: 'Save'})
    await waitFor(() => {
      assert.notEqual(saveButton.getAttribute('aria-disabled'), 'true')
    })

    fireEvent.click(saveButton)
    await waitFor(() => {
      assert.equal(routeHandlers.current.name, 'list')
    })

    await screen.findByText('paid')
    assert.equal((api.saveOrder as ReturnType<typeof vi.fn>).mock.calls.length, 1)
    assert.equal((api.listOrders as ReturnType<typeof vi.fn>).mock.calls.length, 1)
  })

  it('asks before discarding unsaved changes when pressing Back', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn(),
      removeOrder: vi.fn(),
    }

    render(<TestApp api={api} initialRoute={{name: 'detail', id: '1'}} />)

    const address = await screen.findByLabelText('Shipping Address')
    fireEvent.change(address, {target: {value: 'Changed'}})
    fireEvent.click(screen.getByRole('button', {name: 'Back'}))

    await screen.findByText('Discard changes?')
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))
    assert.equal(routeHandlers.current.name, 'detail')

    fireEvent.click(screen.getByRole('button', {name: 'Back'}))
    await screen.findByText('Discard changes?')
    fireEvent.click(screen.getByRole('button', {name: 'Discard'}))
    await waitFor(() => {
      assert.equal(routeHandlers.current.name, 'list')
    })
  })

  it('confirms before removing an order from the list', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn(),
      saveOrder: vi.fn(),
      removeOrder: vi.fn().mockResolvedValue(undefined),
    }

    render(<TestApp api={api} />)

    await screen.findByText('Alice')
    fireEvent.click(screen.getByRole('button', {name: 'Delete order'}))
    await screen.findByText('Remove order?')
    fireEvent.click(screen.getByRole('button', {name: 'Remove'}))

    await waitFor(() => {
      assert.isNull(screen.queryByText('Alice'))
    })
    assert.equal((api.removeOrder as ReturnType<typeof vi.fn>).mock.calls[0]?.[0], '1')
  })
})
