import {notifications} from '@mantine/notifications'
import {createMemoryHistory} from '@tanstack/react-router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-react'
import {App, makeQueryClient} from '@/App'
import {HttpApiError, UnreachableError} from '@/orders/data-access/orders-api'
import {makeAppRouter} from '@/router'
import {useUiStore} from '@/shared/confirmation-store'
import {makeOrder, makeOrdersApi, makeOrderSummary} from '@/testing/fixtures'

describe('React Example BP app flows & routing', () => {
  beforeEach(() => {
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  afterEach(() => {
    notifications.clean()
    vi.restoreAllMocks()
  })

  it('redirects unknown paths to the order list', async () => {
    const api = makeOrdersApi({
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [makeOrderSummary({id: '1', userName: 'Alice'})], users: []}),
    })
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/unknown/route']}))
    await render(<App router={router} queryClient={makeQueryClient()} api={api} />)

    await expect.element(page.getByRole('heading', {level: 1, name: 'Orders'})).toBeVisible()
    await expect.element(page.getByText('Alice')).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
  })

  it('lists orders, edits status and address with live validation, saves, and updates the list cache without reloading', async () => {
    const sampleOrder = makeOrder({id: '1', shippingAddress: 'Old Address'})
    const sampleSummary = makeOrderSummary({id: '1', userName: 'Alice', paymentStatus: 'unpaid'})
    const api = makeOrdersApi({
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary], users: []}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn().mockImplementation(async (order) => order),
    })
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/']}))
    await render(<App router={router} queryClient={makeQueryClient()} api={api} />)

    await expect.element(page.getByText('Alice')).toBeVisible()
    await page.getByText('Alice').click()

    const address = page.getByLabelText('Shipping Address')
    await expect.element(address).toHaveValue('Old Address')

    await userEvent.clear(address)
    await userEvent.type(address, '   ')
    await expect.element(page.getByText('Shipping address is required')).toBeVisible()
    await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

    await userEvent.clear(address)
    await userEvent.type(address, 'New Address')
    await page.getByRole('combobox', {name: 'Payment Status'}).click()
    await page.getByRole('option', {name: 'paid', exact: true}).click()
    await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()

    await page.getByRole('button', {name: 'Save'}).click()
    await expect.poll(() => router.state.location.pathname).toBe('/')
    await expect.element(page.getByText('paid')).toBeVisible()
    expect(api.saveOrder).toHaveBeenCalledTimes(1)
    expect(api.listOrders).toHaveBeenCalledTimes(1)
  })

  it('retries a query twice, and only when the backend is unreachable', () => {
    const retry = makeQueryClient().getDefaultOptions().queries?.retry as (failureCount: number, error: Error) => boolean

    expect(retry(0, new UnreachableError())).toBe(true)
    expect(retry(1, new UnreachableError())).toBe(true)
    expect(retry(2, new UnreachableError())).toBe(false)
    expect(retry(0, new HttpApiError('Order "9" is not found', 404, 'not-found'))).toBe(false)
  })
})
