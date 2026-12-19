import {createMemoryHistory} from '@tanstack/react-router'
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {App, makeQueryClient} from '@/App'
import {makeAppRouter} from '@/router'
import {useUiStore} from '@/shared/confirmation-store'
import type {Order, OrderSummary} from './orders/data-access/order'
import type {OrdersApiClient} from './orders/data-access/orders-api'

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

describe('React Example BP app flows', () => {
  afterEach(() => {
    cleanup()
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  it('lists orders, edits an order with live validation, saves, and updates the list without reloading', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn().mockImplementation(async (order: Order) => order),
      removeOrder: vi.fn().mockResolvedValue(undefined),
    }
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/']}))
    render(<App router={router} queryClient={makeQueryClient()} api={api} />)

    await screen.findByText('Alice')
    fireEvent.click(screen.getByText('Alice'))

    const address = await screen.findByLabelText('Shipping Address')
    assert.equal((address as HTMLInputElement).value, 'Old Address')

    fireEvent.change(address, {target: {value: '   '}})
    await screen.findByText('Shipping address is required')
    assert.isTrue((screen.getByRole('button', {name: 'Save'}) as HTMLButtonElement).disabled)

    fireEvent.change(address, {target: {value: 'New Address'}})
    await waitFor(() => {
      assert.isFalse((screen.getByRole('button', {name: 'Save'}) as HTMLButtonElement).disabled)
    })

    fireEvent.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => {
      assert.equal(router.state.location.pathname, '/')
    })
    assert.equal((api.saveOrder as ReturnType<typeof vi.fn>).mock.calls.length, 1)
    assert.equal((api.listOrders as ReturnType<typeof vi.fn>).mock.calls.length, 1)
  })

  it('asks before discarding unsaved changes when leaving', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn(),
      removeOrder: vi.fn(),
    }
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/orders/1']}))
    render(<App router={router} queryClient={makeQueryClient()} api={api} />)

    const address = await screen.findByLabelText('Shipping Address')
    fireEvent.change(address, {target: {value: 'Changed'}})
    fireEvent.click(screen.getByRole('button', {name: 'Back'}))

    const dialog = await screen.findByRole('alertdialog')
    assert.include(dialog.textContent, 'Discard changes?')
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))
    assert.equal(router.state.location.pathname, '/orders/1')

    fireEvent.click(screen.getByRole('button', {name: 'Back'}))
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByRole('button', {name: 'Discard'}))
    await waitFor(() => {
      assert.equal(router.state.location.pathname, '/')
    })
  })

  it('confirms before removing an order from the list', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn(),
      saveOrder: vi.fn(),
      removeOrder: vi.fn().mockResolvedValue(undefined),
    }
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/']}))
    render(<App router={router} queryClient={makeQueryClient()} api={api} />)

    await screen.findByText('Alice')
    fireEvent.click(screen.getByRole('button', {name: 'Delete order'}))
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByRole('button', {name: 'Remove'}))

    await waitFor(() => {
      assert.isNull(screen.queryByText('Alice'))
    })
    assert.equal((api.removeOrder as ReturnType<typeof vi.fn>).mock.calls[0]?.[0], '1')
  })
})
