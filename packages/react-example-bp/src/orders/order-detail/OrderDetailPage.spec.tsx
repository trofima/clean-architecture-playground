import {HttpResponse} from 'msw'
import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {answerOnce, backend, failOnce, holdResponse, recordRequests} from '@/testing/backend'
import {makeOrder, makeOrderDto, makeUser} from '@/testing/fixtures'
import {renderApp} from '@/testing/render-app'
import {orderKeys} from '../data-access/queries'

const heading = () => page.getByRole('heading', {level: 1})
const address = () => page.getByLabelText('Shipping Address')
const saveButton = () => page.getByRole('button', {name: /^(Save|Saving\.\.\.)$/})
const backButton = () => page.getByRole('button', {name: 'Back'})
const discardConfirmation = () =>
  page.getByRole('alertdialog', {name: 'Changes will be lost. Are you sure you want to close this order?'})

const chooseSelect = async (label: string, option: string) => {
  await page.getByRole('combobox', {name: label}).click()
  await page.getByRole('option', {name: option, exact: true}).click()
}

const changeAddress = async (value: string) => {
  await expect.element(address()).toBeVisible()
  await userEvent.clear(address())
  await userEvent.type(address(), value)
}

describe('OrderDetailPage', () => {
  describe('loading & display', () => {
    it('sets the document title and shows it loads, with Back and Save disabled', async () => {
      const release = holdResponse('get', '/orders/:id')
      await renderApp('/orders/5')

      await expect.element(page.getByRole('status')).toMatchTextContent('Loading order...')
      expect(document.title).toBe('Order #5 — React Example BP')
      await expect.element(heading()).toMatchTextContent(/^Order$/)
      await expect.element(backButton()).toBeDisabled()
      await expect.element(saveButton()).toBeDisabled()

      release()
      await expect.element(heading()).toMatchTextContent('Order #5')
    })

    it('shows the loaded order, its user and dates read-only, and its id in the navigation', async () => {
      backend.seed({
        orders: [makeOrderDto({
          id: '7',
          user: '4',
          createdDate: '2023-11-12T08:12:01.010Z',
          updatedDate: '2024-12-24T17:57:03.444Z',
          sum: 1.125,
          paymentStatus: 'paid',
          fulfillmentStatus: 'fulfilled',
          shippingAddress: 'Shipping Ln 3',
        })],
        users: [makeUser({id: '4', name: 'Ada Lovelace', billingAddress: 'Billing Pl 4'})],
      })
      await renderApp('/orders/7')

      await expect.element(heading()).toMatchTextContent('Order #7')
      await expect.element(page.getByRole('navigation')).toMatchTextContent('React Console/Orders/#7')
      await expect.element(page.getByText('Ada Lovelace · $1.13')).toBeVisible()
      await expect.element(page.getByLabelText('User Name')).toHaveValue('Ada Lovelace')
      await expect.element(page.getByLabelText('Sum')).toHaveValue('$1.13')
      await expect.element(page.getByLabelText('Created Date')).toHaveValue('2023-11-12, 08:12')
      await expect.element(page.getByLabelText('Updated Date')).toHaveValue('2024-12-24, 17:57')
      await expect.element(page.getByLabelText('Billing Address')).toHaveValue('Billing Pl 4')
      await expect.element(address()).toHaveValue('Shipping Ln 3')
      await expect.element(page.getByRole('combobox', {name: 'Payment Status'})).toHaveValue('paid')
      await expect.element(page.getByRole('combobox', {name: 'Fulfillment Status'})).toHaveValue('fulfilled')

      for (const label of ['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])
        await expect.element(page.getByLabelText(label)).toBeDisabled()
      await expect.element(address()).toBeEnabled()
      await expect.element(backButton()).toBeEnabled()
      await expect.element(saveButton()).toBeDisabled()
    })

    ;([
      {description: 'with its code', fail: () => undefined, url: '/orders/999', shown: 'Order "999" is not found (not-found)'},
      {
        description: 'without a message, by its status',
        fail: () => answerOnce('get', '/orders/:id', () => new HttpResponse('Bad Gateway', {status: 502, statusText: 'Bad Gateway'})),
        url: '/orders/5',
        shown: 'The backend failed with 502 Bad Gateway (backend-failure)',
      },
    ]).forEach(({description, fail, url, shown}) => {
      it(`shows a failed load ${description}, and goes back without asking`, async () => {
        fail()
        const {router} = await renderApp(url)

        const alert = page.getByRole('alert')
        await expect.element(alert).toMatchTextContent('Order loading failed with error')
        await expect.element(alert).toMatchTextContent(shown)
        await expect.element(saveButton()).toBeDisabled()

        await backButton().click()
        await expect.poll(() => router.state.location.pathname).toBe('/')
      })
    })

    it('takes the user of an order opened from the list from the users the list brought', async () => {
      await renderApp()
      await expect.element(page.getByText('#5', {exact: true})).toBeVisible()
      const requests = recordRequests()

      await page.getByText('#5', {exact: true}).click()

      await expect.element(page.getByLabelText('User Name')).toHaveValue('Bob Jones')
      expect(requests).toEqual(['GET /api/orders/5'])
    })

    it('shows an order cached less than a minute ago without loading it again', async () => {
      const {router} = await renderApp('/orders/5')
      await expect.element(heading()).toMatchTextContent('Order #5')
      await backButton().click()
      await expect.element(page.getByRole('heading', {name: 'Orders'})).toBeVisible()
      const requests = recordRequests()

      await router.navigate({to: '/orders/$id', params: {id: '5'}})

      await expect.element(heading()).toMatchTextContent('Order #5')
      expect(requests.filter((request) => request.startsWith('GET /api/orders/'))).toEqual([])
    })

    it('loads an order cached longer than a minute anew, showing it loads instead of the cached one', async () => {
      const {router, queryClient} = await renderApp('/')
      queryClient.setQueryData(orderKeys.detail('5'), makeOrder({id: '5', shippingAddress: 'Cached St'}), {updatedAt: Date.now() - 61_000})
      const release = holdResponse('get', '/orders/:id')

      await router.navigate({to: '/orders/$id', params: {id: '5'}})

      await expect.element(page.getByRole('status')).toMatchTextContent('Loading order...')
      await expect.element(page.getByLabelText('Shipping Address')).not.toBeInTheDocument()
      release()
      await expect.element(address()).toHaveValue('200 Shipping St')
    })

    it('loads another order when its URL is opened', async () => {
      backend.orders[5] = {...backend.orders[5]!, shippingAddress: 'Addr 6'}
      const {router} = await renderApp('/orders/5')
      await expect.element(address()).toHaveValue('200 Shipping St')

      await router.navigate({to: '/orders/$id', params: {id: '6'}})

      await expect.element(heading()).toMatchTextContent('Order #6')
      await expect.element(address()).toHaveValue('Addr 6')
    })
  })

  describe('editing & validation', () => {
    it('lets the order be saved only while it differs from the loaded one', async () => {
      await renderApp('/orders/5')
      await expect.element(heading()).toMatchTextContent('Order #5')
      await expect.element(saveButton()).toBeDisabled()

      await chooseSelect('Payment Status', 'paid')
      await expect.element(saveButton()).toBeEnabled()
      await chooseSelect('Payment Status', 'unpaid')
      await expect.element(saveButton()).toBeDisabled()

      await chooseSelect('Fulfillment Status', 'fulfilled')
      await expect.element(saveButton()).toBeEnabled()
      await chooseSelect('Fulfillment Status', 'pending')
      await expect.element(saveButton()).toBeDisabled()
    })

    it('checks the shipping address as it is typed, not saving it blank', async () => {
      await renderApp('/orders/5')

      await changeAddress('   ')
      await expect.element(page.getByText('Shipping address is required')).toBeVisible()
      await expect.element(saveButton()).toBeDisabled()

      await changeAddress('400 Updated Blvd')
      await expect.element(page.getByText('Shipping address is required')).not.toBeInTheDocument()
      await expect.element(saveButton()).toBeEnabled()
    })
  })

  describe('saving', () => {
    it('shows it saves with the form disabled, saves the changes, and goes back without asking', async () => {
      const {router, screen} = await renderApp('/orders/5')
      await expect.element(heading()).toMatchTextContent('Order #5')
      await chooseSelect('Payment Status', 'paid')
      await chooseSelect('Fulfillment Status', 'fulfilled')
      await changeAddress('New Address 1')
      const release = holdResponse('put', '/orders/:id')

      await saveButton().click()

      await expect.element(page.getByRole('button', {name: 'Saving...'})).toBeDisabled()
      await expect.element(backButton()).toBeDisabled()
      await expect.element(address()).toBeDisabled()
      expect(screen.container.querySelector('.mantine-Progress-root')).not.toBeNull()
      release()
      await expect.poll(() => router.state.location.pathname).toBe('/')
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
      expect(backend.orders[4]).toMatchObject({id: '5', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', shippingAddress: 'New Address 1'})
    })

    it('saves on Enter in the shipping address', async () => {
      const {router} = await renderApp('/orders/5')

      await changeAddress('Enter St{Enter}')

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(backend.orders[4]?.shippingAddress).toBe('Enter St')
    })

    it('shows the order as saved when opened again', async () => {
      const {router} = await renderApp('/orders/5')
      answerOnce('put', '/orders/:id', () =>
        HttpResponse.json({...backend.orders[4], shippingAddress: 'Saved St', updatedDate: '2024-03-04T05:06:00.000Z'}))
      await changeAddress('Saved St')
      await saveButton().click()
      await expect.poll(() => router.state.location.pathname).toBe('/')
      const requests = recordRequests()

      await router.navigate({to: '/orders/$id', params: {id: '5'}})

      await expect.element(address()).toHaveValue('Saved St')
      await expect.element(page.getByLabelText('Updated Date')).toHaveValue('2024-03-04, 05:06')
      expect(requests).toEqual([])
    })

    it('notifies an invalid saved order and keeps the changes to save again', async () => {
      const {router} = await renderApp('/orders/5')
      answerOnce('put', '/orders/:id', () => HttpResponse.json({...backend.orders[4], updatedDate: 'yesterday'}))

      await changeAddress('Retry Address')
      await saveButton().click()

      await expect.element(page.getByText('Invalid order record: has invalid fields: updatedDate')).toBeVisible()
      expect(router.state.location.pathname).toBe('/orders/5')
      await expect.element(address()).toHaveValue('Retry Address')
      await expect.element(saveButton()).toBeEnabled()
    })

    it('notifies a failed save and keeps the changes to save again', async () => {
      const {router} = await renderApp('/orders/5')
      failOnce('put', '/orders/:id', 409, {message: 'Conflict'})

      await changeAddress('Retry Address')
      await saveButton().click()

      await expect.element(page.getByText('Conflict')).toBeVisible()
      expect(router.state.location.pathname).toBe('/orders/5')
      await expect.element(address()).toHaveValue('Retry Address')
      await expect.element(saveButton()).toBeEnabled()
    })

    it('saves nothing when the unchanged form is submitted', async () => {
      const {screen} = await renderApp('/orders/5')
      await expect.element(heading()).toMatchTextContent('Order #5')
      const requests = recordRequests()

      screen.container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(requests).toEqual([])
    })

    it('stays where the user went when the order is left while it saves', async () => {
      const {router} = await renderApp()
      await page.getByText('#5', {exact: true}).click()
      await changeAddress('Left St')
      const release = holdResponse('put', '/orders/:id')
      await saveButton().click()
      await expect.element(page.getByRole('button', {name: 'Saving...'})).toBeVisible()

      void router.navigate({to: '/'})
      await discardConfirmation().getByRole('button', {name: 'Confirm'}).click()
      await page.getByText('#6', {exact: true}).click()
      await expect.element(heading()).toMatchTextContent('Order #6')
      release()

      await expect.poll(() => backend.orders[4]?.shippingAddress).toBe('Left St')
      await new Promise((resolve) => setTimeout(resolve, 100))
      expect(router.state.location.pathname).toBe('/orders/6')
    })
  })

  describe('closing & unsaved changes', () => {
    it('goes to the list, in place of the order, from an order opened directly', async () => {
      const {router} = await renderApp('/orders/5')
      await expect.element(heading()).toMatchTextContent('Order #5')

      await backButton().click()

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(router.history.length).toBe(1)
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('goes back to the list from an order opened from it', async () => {
      const {router} = await renderApp()
      await page.getByText('#5', {exact: true}).click()
      await expect.element(heading()).toMatchTextContent('Order #5')

      await backButton().click()

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(router.history.location.state.__TSR_index).toBe(0)
    })

    it('asks before discarding the changes on Back, staying when declined and leaving when confirmed', async () => {
      const {router} = await renderApp('/orders/5')
      await changeAddress('Unsaved Change')

      await backButton().click()
      await expect.element(discardConfirmation()).toBeVisible()
      await discardConfirmation().getByRole('button', {name: 'Cancel'}).click()
      expect(router.state.location.pathname).toBe('/orders/5')
      await expect.element(address()).toHaveValue('Unsaved Change')

      await backButton().click()
      await discardConfirmation().getByRole('button', {name: 'Confirm'}).click()

      await expect.poll(() => router.state.location.pathname).toBe('/')
      expect(backend.orders[4]?.shippingAddress).toBe('200 Shipping St')
    })

    // The browser's back is checked end to end: the in-memory history of these tests blocks only navigation
    it('asks before discarding the changes when the order is left by navigating', async () => {
      const {router} = await renderApp('/orders/5')
      await changeAddress('Unsaved Change')

      void router.navigate({to: '/'})

      await expect.element(discardConfirmation()).toBeVisible()
      await discardConfirmation().getByRole('button', {name: 'Cancel'}).click()
      expect(router.state.location.pathname).toBe('/orders/5')
    })
  })
})
