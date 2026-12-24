import {http, HttpResponse} from 'msw'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-svelte'
import {backend} from '../../../mocks/backend.ts'
import {network} from '../../../mocks/browser.ts'
import {makeOrderRecord, makeUser} from '../../../mocks/data.ts'
import {kit, navigate, resetKit} from '../../../test/kit-mocks.ts'
import {holdResponse, recordRequests} from '../../../test/network.ts'
import WithLayout from '../../../test/WithLayout.svelte'
import OrderListPage from '../../+page.svelte'
import OrderPage from './+page.svelte'
import {load} from './+page.ts'

vi.mock('$app/navigation', async () => (await import('../../../test/kit-mocks.ts')).mockNavigation())
vi.mock('$app/state', async () => ({page: (await import('../../../test/kit-mocks.ts')).kit.page}))

// Loads the page's data as the router does, then renders the page with it
const renderPage = async (id = '5') => {
  const data = await load({params: {id}, fetch} as Parameters<typeof load>[0])
  return render(WithLayout, {page: OrderPage, data, params: {id}})
}

const field = (name: string) => page.getByLabelText(name, {exact: true})
const backButton = () => page.getByRole('button', {name: 'Back'})
const saveButton = () => page.getByRole('button', {name: /^(Save|Saving\.\.\.)$/})
const dialog = () => page.getByRole('alertdialog')

beforeEach(() => {
  resetKit()
  vi.spyOn(history, 'back').mockImplementation(() => {})
  backend.seed({
    orders: [makeOrderRecord({
      id: '5',
      user: '2',
      sum: 395.95,
      createdDate: '2023-01-29T08:00:00.000Z',
      updatedDate: '2023-02-03T09:15:00.000Z',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
    })],
    users: [makeUser({id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'})],
  })
})
afterEach(() => network.events.removeAllListeners())

describe('order page', () => {
  it('is titled by the order', async () => {
    await renderPage()
    expect(document.title).toBe('Order #5 — Svelte Example BP')
  })

  it('tells it is loading the order, not letting it be left or saved', async () => {
    const release = holdResponse(network, 'get', '*/api/orders/:id')
    await renderPage()

    await expect.element(page.getByRole('status')).toHaveTextContent('Loading order...')
    await expect.element(backButton()).toBeDisabled()
    await expect.element(saveButton()).toBeDisabled()
    release()
  })

  it('shows the order as the user reads it', async () => {
    await renderPage()

    await expect.element(page.getByRole('heading', {name: 'Order #5'})).toBeVisible()
    await expect.element(field('User Name')).toHaveValue('Chmykh Zhvykh')
    await expect.element(field('Sum')).toHaveValue('$395.95')
    await expect.element(field('Created Date')).toHaveValue('2023-01-29, 08:00')
    await expect.element(field('Updated Date')).toHaveValue('2023-02-03, 09:15')
    await expect.element(field('Billing Address')).toHaveValue('Ukraine, Donetsk, Lisnyi blvd, 1')
    await expect.element(field('Payment Status')).toHaveValue('unpaid')
    await expect.element(field('Fulfillment Status')).toHaveValue('pending')
    await expect.element(field('Shipping Address')).toHaveValue('Ukraine, Melitopol, Sonyachna St, 23')
    for (const name of ['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])
      await expect.element(field(name)).toHaveAttribute('readonly')
    await expect.element(backButton()).toBeEnabled()
    await expect.element(saveButton()).toBeDisabled()
  })

  describe('failing to load the order', () => {
    it('shows why', async () => {
      await renderPage('999')
      await expect.element(page.getByRole('alert'))
        .toHaveTextContent('Order loading failed with error: Order "999" is not found (not-found)')
    })

    it('shows invalid data from the backend as a failure', async () => {
      network.use(http.get('*/api/users/:id', () => HttpResponse.json({id: '2'})))
      await renderPage()
      await expect.element(page.getByRole('alert')).toHaveTextContent(
        'Order loading failed with error: Invalid user record: has invalid fields: name, billingAddress (invalid-record)',
      )
    })

    it('lets the order be left', async () => {
      await renderPage('999')
      await backButton().click()
      expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/', {replace: true})
    })

    it('notifies why it could not leave', async () => {
      kit.preloadCode.mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'))
      await renderPage('999')

      await backButton().click()

      await expect.element(page.getByRole('alert').getByText('Failed to fetch dynamically imported module')).toBeVisible()
    })
  })

  describe('editing', () => {
    it('lets the changed order be saved', async () => {
      await renderPage()

      await field('Payment Status').selectOptions('Paid')

      await expect.element(field('Payment Status')).toHaveValue('paid')
      await expect.element(saveButton()).toBeEnabled()
    })

    it('tells the shipping address is required, as it is typed', async () => {
      await renderPage()

      await field('Shipping Address').fill(' ')

      await expect.element(page.getByText('Shipping address is required')).toBeVisible()
      await expect.element(field('Shipping Address')).toHaveAttribute('aria-invalid', 'true')
      await expect.element(saveButton()).toBeDisabled()
      await field('Shipping Address').fill('Kyiv')
      await expect.element(page.getByText('Shipping address is required')).not.toBeInTheDocument()
      await expect.element(field('Shipping Address')).toHaveAttribute('aria-invalid', 'false')
      await expect.element(saveButton()).toBeEnabled()
    })
  })

  describe('saving', () => {
    it('saves the changes, then closes the order', async () => {
      kit.page.state = {openedInApp: true}
      await renderPage()
      await field('Fulfillment Status').selectOptions('Fulfilled')
      await field('Shipping Address').fill('Ukraine, Kyiv, Khreshchatyk St, 1')

      await saveButton().click()

      await vi.waitFor(() => expect(history.back).toHaveBeenCalledOnce())
      expect(backend.orders[0]).toMatchObject({fulfillmentStatus: 'fulfilled', shippingAddress: 'Ukraine, Kyiv, Khreshchatyk St, 1'})
    })

    it('updates the shared list with the saved statuses without fetching it again', async () => {
      const requests = recordRequests(network)
      const view = await render(WithLayout, {page: OrderListPage})
      await expect.element(page.getByRole('cell', {name: 'unpaid'})).toBeVisible()

      const params = {id: '5'}
      const data = await load({params, fetch} as Parameters<typeof load>[0])
      await view.rerender({page: OrderPage, data, params})
      await field('Payment Status').selectOptions('Paid')
      await field('Fulfillment Status').selectOptions('Fulfilled')
      await saveButton().click()
      await vi.waitFor(() => expect(kit.goto).toHaveBeenCalledWith('/', {replace: true}))

      await view.rerender({page: OrderListPage})
      await expect.element(page.getByRole('cell', {name: 'paid', exact: true})).toBeVisible()
      await expect.element(page.getByRole('cell', {name: 'fulfilled'})).toBeVisible()
      expect(requests.filter(request => request.startsWith('GET /api/orders?'))).toHaveLength(1)
    })

    it('saves on Enter in a field', async () => {
      await renderPage()
      await field('Shipping Address').fill('Lviv')

      await userEvent.keyboard('{Enter}')

      await vi.waitFor(() => expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/', {replace: true}))
      expect(backend.orders[0]?.shippingAddress).toBe('Lviv')
    })

    it('tells it is saving, not letting the order be changed or left', async () => {
      const release = holdResponse(network, 'put', '*/api/orders/:id')
      await renderPage()
      await field('Shipping Address').fill('Lviv')

      await saveButton().click()

      await expect.element(saveButton()).toHaveTextContent('Saving...')
      await expect.element(saveButton()).toBeDisabled()
      await expect.element(backButton()).toBeDisabled()
      for (const name of ['Payment Status', 'Fulfillment Status', 'Shipping Address'])
        await expect.element(field(name)).toBeDisabled()
      release()
    })

    it('notifies why it could not save, keeping the changes', async () => {
      network.use(http.put('*/api/orders/:id', () => HttpResponse.json({message: 'Oj vej'}, {status: 500})))
      await renderPage()
      await field('Shipping Address').fill('Lviv')

      await saveButton().click()

      await expect.element(page.getByRole('alert').getByText('Oj vej')).toBeVisible()
      await expect.element(field('Shipping Address')).toHaveValue('Lviv')
      await expect.element(saveButton()).toBeEnabled()
      expect(kit.goto).not.toHaveBeenCalled()
    })
  })

  describe('leaving with changes', () => {
    const changed = async () => {
      await renderPage()
      await field('Shipping Address').fill('Elsewhere')
    }

    it('leaves an unchanged order without asking', async () => {
      await renderPage()
      await expect.element(field('Shipping Address')).toBeVisible()

      await backButton().click()

      expect(dialog().query()).toBeNull()
      expect(kit.goto).toHaveBeenCalledOnce()
    })

    it('asks to confirm losing them, staying when cancelled', async () => {
      await changed()

      await backButton().click()
      await expect.element(dialog()).toHaveAccessibleDescription('Changes will be lost. Are you sure you want to close this order?')
      await dialog().getByRole('button', {name: 'Cancel'}).click()

      await expect.element(field('Shipping Address')).toHaveValue('Elsewhere')
      expect(kit.goto).not.toHaveBeenCalled()
    })

    it('discards them and leaves, when confirmed', async () => {
      await changed()

      await backButton().click()
      await dialog().getByRole('button', {name: 'Confirm'}).click()

      await vi.waitFor(() => expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/', {replace: true}))
      await expect.element(field('Shipping Address')).toHaveValue('Ukraine, Melitopol, Sonyachna St, 23')
    })

    it('asks, however the order is left within the app', async () => {
      await changed()

      expect(navigate({type: 'link', to: '/orders/6'}).cancelled).toBe(true)

      await expect.element(dialog()).toBeVisible()
    })
  })
})
