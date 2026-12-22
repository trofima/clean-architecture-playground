import {describe, expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {answerOnce, backend, failOnce, holdResponse, recordRequests} from '@/testing/backend'
import {makeOrderDto, makeOrderDtos, makeUser} from '@/testing/fixtures'
import {renderApp} from '@/testing/render-app'
import {HttpResponse} from 'msw'

const list = () => page.getByRole('region', {name: 'Order list'})
const orderRows = () => list().getByRole('rowgroup').nth(1).getByRole('row')
const orderRow = (id: string) => orderRows().filter({has: page.getByText(`#${id}`, {exact: true})})
const footer = () => list().element().querySelector('footer')!
const skeletonRows = () => list().element().querySelectorAll('tbody tr[aria-hidden="true"]')

const scrollToEnd = () => window.scrollTo(0, document.documentElement.scrollHeight)
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

describe('OrderListPage', () => {
  describe('loading & rendering', () => {
    it('sets the document title and shows skeleton rows with Refresh disabled while the first page loads', async () => {
      const release = holdResponse('get', '/orders')
      await renderApp()

      await expect.element(page.getByRole('button', {name: 'Refreshing...'})).toBeDisabled()
      expect(document.title).toBe('Order List — React Example BP')
      expect(skeletonRows().length).toBe(5)
      expect(list().element().querySelector('.mantine-Progress-root')).not.toBeNull()

      release()
      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
      expect(skeletonRows().length).toBe(0)
    })

    it('shows orders with user initials, dates, sums, statuses, totals and paging', async () => {
      backend.seed({
        orders: [
          makeOrderDto({id: '1', user: '1', createdDate: '2023-11-12T08:12:01.010Z', sum: 1234.5}),
          makeOrderDto({id: '2', user: 'gone', createdDate: '2024-12-24T17:57:03.444Z', sum: 1.125, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
          ...makeOrderDtos(10, 3),
        ],
        users: [makeUser({id: '1', name: 'evan Gutmann'}), makeUser({id: '2'}), makeUser({id: '3'})],
      })
      await renderApp()

      const first = orderRow('1')
      await expect.element(first).toMatchTextContent('E')
      await expect.element(first).toMatchTextContent('evan Gutmann')
      await expect.element(first).toMatchTextContent('2023-11-12, 08:12')
      await expect.element(first).toMatchTextContent('$1,234.50')
      await expect.element(first).toMatchTextContent(/unpaid.*pending/)
      const second = orderRow('2')
      await expect.element(second).toMatchTextContent('?')
      await expect.element(second).toMatchTextContent('2024-12-24, 17:57')
      await expect.element(second).toMatchTextContent('$1.13')
      await expect.element(second).toMatchTextContent(/paid.*fulfilled/)
      await expect.element(page.getByText('Total Orders')).toBeVisible()
      expect(footer().textContent).toContain('Page 1/2')
      expect(footer().textContent).toContain('10 of 12')
    })

    it('shows an empty list with 0/0 paging and no error', async () => {
      backend.seed({orders: []})
      await renderApp()

      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
      expect(footer().textContent).toContain('Page 0/0')
      expect(footer().textContent).toContain('0 of 0')
      await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
    })

    ;([
      {description: 'with its code', fail: () => failOnce('get', '/orders', 503, {message: 'Server down', code: 'unavailable'}), shown: 'Server down (unavailable)'},
      {
        description: 'without a message, by its status',
        fail: () => answerOnce('get', '/orders', () => new HttpResponse('Bad Gateway', {status: 502, statusText: 'Bad Gateway'})),
        shown: 'The backend failed with 502 Bad Gateway (backend-failure)',
      },
    ]).forEach(({description, fail, shown}) => {
      it(`shows the failure of the first load in place of the list, ${description}`, async () => {
        fail()
        await renderApp()

        const alert = page.getByRole('alert')
        await expect.element(alert).toMatchTextContent('Failed to load orders')
        await expect.element(alert).toMatchTextContent(shown)
        await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
      })
    })
  })

  describe('refresh & infinite scroll', () => {
    it('loads the orders anew on Refresh', async () => {
      await renderApp()
      await expect.element(orderRow('1')).toMatchTextContent('$10.00')

      backend.orders[0] = {...backend.orders[0]!, sum: 99}
      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(orderRow('1')).toMatchTextContent('$99.00')
    })

    it('notifies a failed refresh and keeps the orders shown', async () => {
      await renderApp()
      await expect.element(orderRow('1')).toBeVisible()

      failOnce('get', '/orders', 500, {message: 'Refresh failed'})
      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(page.getByText('Refresh failed')).toBeVisible()
      await expect.element(orderRow('1')).toBeVisible()
      await expect.element(page.getByText('Failed to load orders')).not.toBeInTheDocument()
    })

    it('loads the next page once the end of the list is scrolled to, showing it loads more', async () => {
      await renderApp()
      await expect.element(orderRow('10')).toBeVisible()

      const release = holdResponse('get', '/orders')
      scrollToEnd()

      await expect.element(page.getByText('Loading more...')).toBeVisible()
      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeDisabled()
      release()
      await expect.element(orderRow('12')).toBeVisible()
      await expect.poll(() => footer().textContent).toContain('Page 2/2')
      expect(footer().textContent).toContain('12 of 12')
    })

    it('notifies a failure to load more and keeps the orders shown', async () => {
      await renderApp()
      await expect.element(orderRow('10')).toBeVisible()

      failOnce('get', '/orders', 500, {message: 'Next page failed'})
      scrollToEnd()

      await expect.element(page.getByText('Next page failed')).toBeVisible()
      await expect.element(orderRow('1')).toBeVisible()
    })

    it('does not load more again while the end stays in view after a failure, but once it is scrolled to again', async () => {
      const viewport = {width: window.innerWidth, height: window.innerHeight}
      await page.viewport(414, 500)
      backend.seed({orders: makeOrderDtos(30)})
      await renderApp()
      await expect.element(orderRow('10')).toBeVisible()
      const requests = recordRequests()

      failOnce('get', '/orders', 500, {message: 'Next page failed'})
      scrollToEnd()
      await expect.element(page.getByText('Next page failed')).toBeVisible()
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(requests.filter((request) => request.startsWith('GET /api/orders'))).toHaveLength(1)

      window.scrollTo(0, 0)
      await nextFrame()
      scrollToEnd()

      await expect.element(orderRow('20')).toBeInTheDocument()
      expect(requests.filter((request) => request.startsWith('GET /api/orders'))).toHaveLength(2)
      window.scrollTo(0, 0)
      await page.viewport(viewport.width, viewport.height)
    })

    it('shows the skeleton, not the failure, while loading a failed list again', async () => {
      failOnce('get', '/orders', 500, {message: 'Server down', code: 'server-down'})
      await renderApp()
      await expect.element(page.getByText('Failed to load orders')).toBeVisible()

      const release = holdResponse('get', '/orders')
      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(page.getByRole('button', {name: 'Refreshing...'})).toBeDisabled()
      await expect.element(page.getByText('Failed to load orders')).not.toBeInTheDocument()
      expect(skeletonRows().length).toBe(5)
      release()
      await expect.element(orderRow('1')).toBeVisible()
    })
  })

  describe('opening orders', () => {
    it('opens an order on a click on its row', async () => {
      const {router} = await renderApp()

      await orderRow('3').click()

      await expect.poll(() => router.state.location.pathname).toBe('/orders/3')
    })

    ;([
      {description: 'Enter', key: 'Enter', opens: true},
      {description: 'Space', key: ' ', opens: true},
      {description: 'another key', key: 'a', opens: false},
    ]).forEach(({description, key, opens}) => {
      it(`${opens ? 'opens' : 'does not open'} an order on ${description}`, async () => {
        const {router} = await renderApp()
        await expect.element(orderRow('3')).toBeVisible()

        orderRow('3').element().dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}))

        await expect.poll(() => router.state.location.pathname).toBe(opens ? '/orders/3' : '/')
      })
    })
  })

  describe('removing orders', () => {
    const confirmation = () => page.getByRole('alertdialog', {name: 'Are you sure you want to remove this order?'})

    it('asks to confirm without opening the order, and keeps it when declined', async () => {
      const {router} = await renderApp()

      await orderRow('1').getByRole('button', {name: 'Delete order'}).click()
      await expect.element(confirmation()).toBeVisible()
      await confirmation().getByRole('button', {name: 'Cancel'}).click()

      await expect.element(confirmation()).not.toBeInTheDocument()
      await expect.element(orderRow('1')).toBeVisible()
      expect(router.state.location.pathname).toBe('/')
      expect(backend.orders).toHaveLength(12)
    })

    it('shows the order being removed, not to be opened or removed again, then removes it', async () => {
      const {router} = await renderApp()
      const release = holdResponse('delete', '/orders/:id')

      await orderRow('1').getByRole('button', {name: 'Delete order'}).click()
      await confirmation().getByRole('button', {name: 'Confirm'}).click()

      await expect.element(orderRow('1').getByRole('progressbar', {name: 'Removing order'})).toBeVisible()
      await expect.element(orderRow('1')).toHaveAttribute('aria-busy', 'true')
      await orderRow('1').click()
      expect(router.state.location.pathname).toBe('/')

      release()
      await expect.element(orderRow('1')).not.toBeInTheDocument()
      expect(footer().textContent).toContain('9 of 11')
    })

    it('notifies a failed removal and keeps the order', async () => {
      await renderApp()
      failOnce('delete', '/orders/:id', 500, {message: 'Removal failed'})

      await orderRow('1').getByRole('button', {name: 'Delete order'}).click()
      await confirmation().getByRole('button', {name: 'Confirm'}).click()

      await expect.element(page.getByText('Removal failed')).toBeVisible()
      await expect.element(orderRow('1').getByRole('button', {name: 'Delete order'})).toBeVisible()
      await expect.element(orderRow('1')).not.toHaveAttribute('aria-busy')
    })

    it('shows the orders of a refreshed list as not being removed, removing an order still listed once removed', async () => {
      await renderApp()
      const release = holdResponse('delete', '/orders/:id')
      await orderRow('1').getByRole('button', {name: 'Delete order'}).click()
      await confirmation().getByRole('button', {name: 'Confirm'}).click()
      await expect.element(orderRow('1')).toHaveAttribute('aria-busy', 'true')

      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(orderRow('1').getByRole('button', {name: 'Delete order'})).toBeVisible()
      await expect.element(orderRow('1')).not.toHaveAttribute('aria-busy')
      release()
      await expect.element(orderRow('1')).not.toBeInTheDocument()
    })

    it('removes nothing when the list was refreshed without the order while confirming', async () => {
      const {queryClient} = await renderApp()
      await orderRow('1').getByRole('button', {name: 'Delete order'}).click()
      await expect.element(confirmation()).toBeVisible()
      const requests = recordRequests()

      backend.orders = backend.orders.filter(({id}) => id !== '1')
      await queryClient.refetchQueries({queryKey: ['orders', 'list']})
      await confirmation().getByRole('button', {name: 'Confirm'}).click()

      await expect.element(confirmation()).not.toBeInTheDocument()
      expect(requests.filter((request) => request.startsWith('DELETE'))).toEqual([])
    })
  })
})
