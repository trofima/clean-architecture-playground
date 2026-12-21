import {notifications} from '@mantine/notifications'
import {createMemoryHistory} from '@tanstack/react-router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-react'
import {App, makeQueryClient} from '@/App'
import {makeAppRouter} from '@/router'
import {useUiStore} from '@/shared/confirmation-store'
import {
  createDeferred,
  makeOrder,
  makeOrdersApi,
  makePage,
  makeUser,
  type MockOrdersApi,
} from '@/testing/fixtures'
import type {Order} from '../data-access/order'
import {HttpApiError} from '../data-access/orders-api'

describe('OrderDetailPage', () => {
  beforeEach(() => {
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  afterEach(() => {
    notifications.clean()
    vi.restoreAllMocks()
  })

  const renderDetail = async (apiOverrides?: Partial<MockOrdersApi>, initialUrl = '/orders/5') => {
    const api = makeOrdersApi({
      listOrders: vi.fn().mockResolvedValue(makePage(['5'])),
      getOrder: vi.fn().mockResolvedValue(makeOrder({id: '5'})),
      ...apiOverrides,
    })
    const router = makeAppRouter(createMemoryHistory({initialEntries: [initialUrl]}))
    const queryClient = makeQueryClient()
    const screen = await render(<App router={router} queryClient={queryClient} api={api} />)
    return {api, router, queryClient, screen}
  }

  const chooseSelect = async (label: string, option: string) => {
    await page.getByRole('combobox', {name: label}).click()
    await page.getByRole('option', {name: option, exact: true}).click()
  }

  describe('loading & display', () => {
    it('sets document title and shows loading state with Back and Save disabled', async () => {
      const pending = createDeferred<Order>()
      await renderDetail({getOrder: vi.fn().mockReturnValue(pending.promise)})

      await expect.element(page.getByRole('status')).toHaveTextContent('Loading order...')
      expect(document.title).toBe('Order #5 — React Example BP')
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order')
      await expect.element(page.getByRole('button', {name: 'Back'})).toBeDisabled()
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

      pending.resolve(makeOrder({id: '5'}))
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')
    })

    it('displays loaded order fields and keeps inspector fields read-only', async () => {
      const order = makeOrder({
        id: '7',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
        sum: 1.125,
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
        shippingAddress: 'Shipping Ln 3',
        user: makeUser({name: 'Ada Lovelace', billingAddress: 'Billing Pl 4'}),
      })
      const {api} = await renderDetail({getOrder: vi.fn().mockResolvedValue(order)}, '/orders/7')

      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #7')
      expect(api.getOrder).toHaveBeenCalledWith('7', expect.any(AbortSignal), expect.any(Function))
      await expect.element(page.getByText('Ada Lovelace · $1.13')).toBeVisible()

      await expect.element(page.getByLabelText('User Name')).toHaveValue('Ada Lovelace')
      await expect.element(page.getByLabelText('Sum')).toHaveValue('$1.13')
      await expect.element(page.getByLabelText('Created Date')).toHaveValue('2023-11-12, 08:12')
      await expect.element(page.getByLabelText('Updated Date')).toHaveValue('2024-12-24, 17:57')
      await expect.element(page.getByLabelText('Billing Address')).toHaveValue('Billing Pl 4')
      await expect.element(page.getByLabelText('Shipping Address')).toHaveValue('Shipping Ln 3')
      await expect.element(page.getByRole('combobox', {name: 'Payment Status'})).toHaveValue('paid')
      await expect.element(page.getByRole('combobox', {name: 'Fulfillment Status'})).toHaveValue('fulfilled')

      for (const label of ['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])
        await expect.element(page.getByLabelText(label)).toBeDisabled()
      await expect.element(page.getByRole('combobox', {name: 'Payment Status'})).toBeEnabled()
      await expect.element(page.getByRole('combobox', {name: 'Fulfillment Status'})).toBeEnabled()
      await expect.element(page.getByLabelText('Shipping Address')).toBeEnabled()
      await expect.element(page.getByRole('button', {name: 'Back'})).toBeEnabled()
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()
    })

    it.each([
      {error: new HttpApiError('Order "999" is not found', 404, 'not-found'), expected: 'Order "999" is not found (not-found)'},
      {error: new Error('Network error'), expected: 'Network error'},
    ])('shows error alert when loading fails and allows going back without confirmation: $expected', async ({error, expected}) => {
      const {router} = await renderDetail({getOrder: vi.fn().mockRejectedValue(error)}, '/orders/999')

      const alert = page.getByRole('alert')
      await expect.element(alert).toBeVisible()
      await expect.element(alert).toMatchTextContent('Order loading failed with error')
      await expect.element(alert).toMatchTextContent(expected)
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

      await page.getByRole('button', {name: 'Back'}).click()
      await expect.poll(() => router.state.location.pathname).toBe('/')
    })

    it('loads a new order when navigating directly to another order id', async () => {
      const getOrder = vi.fn()
        .mockResolvedValueOnce(makeOrder({id: '5', shippingAddress: 'Addr 5'}))
        .mockResolvedValueOnce(makeOrder({id: '6', shippingAddress: 'Addr 6'}))
      const {router} = await renderDetail({getOrder}, '/orders/5')

      await expect.element(page.getByLabelText('Shipping Address')).toHaveValue('Addr 5')
      await router.navigate({to: '/orders/$id', params: {id: '6'}})

      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #6')
      await expect.element(page.getByLabelText('Shipping Address')).toHaveValue('Addr 6')
    })
  })

  describe('editing & validation', () => {
    it('enables Save only while order differs from loaded values', async () => {
      await renderDetail()
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

      await chooseSelect('Payment Status', 'paid')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()

      await chooseSelect('Payment Status', 'unpaid')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

      await chooseSelect('Fulfillment Status', 'fulfilled')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()

      await chooseSelect('Fulfillment Status', 'pending')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()
    })

    it('validates shipping address live and blocks saving until fixed', async () => {
      await renderDetail()
      const address = page.getByLabelText('Shipping Address')
      await expect.element(address).toBeVisible()

      await userEvent.clear(address)
      await userEvent.type(address, '   ')

      await expect.element(page.getByText('Shipping address is required')).toBeVisible()
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

      await userEvent.clear(address)
      await userEvent.type(address, '400 Updated Blvd')

      await expect.element(page.getByText('Shipping address is required')).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()
    })
  })

  describe('saving', () => {
    it('shows saving state, disables controls, submits changes, and returns to list without confirmation', async () => {
      const pendingSave = createDeferred<Order>()
      const initial = makeOrder({id: '5'})
      const {api, router, screen} = await renderDetail({
        getOrder: vi.fn().mockResolvedValue(initial),
        saveOrder: vi.fn().mockReturnValue(pendingSave.promise),
      })

      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')
      await chooseSelect('Payment Status', 'paid')
      await chooseSelect('Fulfillment Status', 'fulfilled')
      const address = page.getByLabelText('Shipping Address')
      await userEvent.clear(address)
      await userEvent.type(address, 'New Address 1')

      await page.getByRole('button', {name: 'Save'}).click()

      await expect.element(page.getByRole('button', {name: 'Saving...'})).toBeDisabled()
      await expect.element(page.getByRole('button', {name: 'Back'})).toBeDisabled()
      await expect.element(address).toBeDisabled()
      expect(screen.container.querySelector('.mantine-Progress-root')).not.toBeNull()

      const expectedSaved = {...initial, paymentStatus: 'paid' as const, fulfillmentStatus: 'fulfilled' as const, shippingAddress: 'New Address 1'}
      expect(api.saveOrder).toHaveBeenCalledWith(expectedSaved)

      pendingSave.resolve(expectedSaved)
      await expect.poll(() => router.state.location.pathname).toBe('/')
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('submits when pressing Enter in Shipping Address', async () => {
      const {api, router} = await renderDetail()
      const address = page.getByLabelText('Shipping Address')
      await expect.element(address).toBeVisible()

      await userEvent.clear(address)
      await userEvent.type(address, 'Enter St{Enter}')

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(api.saveOrder).toHaveBeenCalledTimes(1)
    })

    it('shows error notification and preserves changes when saving fails', async () => {
      const {router} = await renderDetail({
        saveOrder: vi.fn().mockRejectedValue(new HttpApiError('Conflict', 409)),
      })
      const address = page.getByLabelText('Shipping Address')
      await expect.element(address).toBeVisible()

      await userEvent.clear(address)
      await userEvent.type(address, 'Retry Address')
      await page.getByRole('button', {name: 'Save'}).click()

      await expect.element(page.getByText('Conflict')).toBeVisible()
      expect(router.state.location.pathname).toBe('/orders/5')
      await expect.element(address).toHaveValue('Retry Address')
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()
    })

    it('does not call saveOrder when submitting an unchanged form', async () => {
      const {api, screen} = await renderDetail()
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')

      const form = screen.container.querySelector('form')!
      form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))

      expect(api.saveOrder).not.toHaveBeenCalled()
    })
  })

  describe('closing & unsaved changes guard', () => {
    it('navigates directly to list when Back is clicked on an unchanged order opened directly', async () => {
      const {router} = await renderDetail()
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')

      await page.getByRole('button', {name: 'Back'}).click()

      await expect.poll(() => router.state.location.pathname).toBe('/')
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('uses history.back() when opened in-app from the list', async () => {
      const {router} = await renderDetail({}, '/')
      await expect.element(page.getByText('User 5')).toBeVisible()
      await page.getByText('User 5').click()
      await expect.element(page.getByRole('heading', {level: 1})).toHaveTextContent('Order #5')

      const backSpy = vi.spyOn(router.history, 'back')
      await page.getByRole('button', {name: 'Back'}).click()

      expect(backSpy).toHaveBeenCalledTimes(1)
      await expect.poll(() => router.state.location.pathname).toBe('/')
    })

    it('asks before discarding changes on Back and stays when cancelled, leaves when confirmed', async () => {
      const {api, router} = await renderDetail()
      const address = page.getByLabelText('Shipping Address')
      await expect.element(address).toBeVisible()

      await userEvent.clear(address)
      await userEvent.type(address, 'Unsaved Change')
      await page.getByRole('button', {name: 'Back'}).click()

      const dialog = page.getByRole('alertdialog', {name: 'Discard changes?'})
      await expect.element(dialog).toBeVisible()
      await expect.element(dialog).toMatchTextContent('Changes will be lost. Are you sure you want to close this order?')
      await dialog.getByRole('button', {name: 'Cancel'}).click()

      expect(router.state.location.pathname).toBe('/orders/5')
      await expect.element(address).toHaveValue('Unsaved Change')

      await page.getByRole('button', {name: 'Back'}).click()
      await page.getByRole('button', {name: 'Discard'}).click()

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(api.saveOrder).not.toHaveBeenCalled()
    })
  })
})
