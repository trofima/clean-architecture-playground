import {http, HttpResponse} from 'msw'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-svelte'
import {backend} from '../mocks/backend.ts'
import {network} from '../mocks/browser.ts'
import {makeOrderRecord, makeOrderRecords} from '../mocks/data.ts'
import {kit, resetKit} from '../test/kit-mocks.ts'
import {deferred} from '../test/deferred.ts'
import {holdResponse, recordRequests} from '../test/network.ts'
import WithLayout from '../test/WithLayout.svelte'
import OrderListPage from './+page.svelte'

vi.mock('$app/navigation', async () => (await import('../test/kit-mocks.ts')).mockNavigation())
vi.mock('$app/state', async () => ({page: (await import('../test/kit-mocks.ts')).kit.page}))

const renderPage = () => render(WithLayout, {page: OrderListPage})

const orderList = () => page.getByRole('region', {name: 'Order list'})
const paging = () => page.getByTestId('paging')
// The rows of the table's body
const orderRows = () => orderList().getByRole('rowgroup').nth(1).getByRole('row')
const orderRow = (userName: string) => orderRows().filter({hasText: userName})
// The text of each cell of the row, as shown
const cells = (row: ReturnType<typeof orderRows>) =>
  row.getByRole('cell').elements().map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim())
const refreshButton = () => page.getByRole('button', {name: /Refresh/})
const dialog = () => page.getByRole('alertdialog')

beforeEach(() => resetKit())
afterEach(() => network.events.removeAllListeners())

describe('order list page', () => {
  it('is titled', async () => {
    await renderPage()
    expect(document.title).toBe('Order List — Svelte Example BP')
  })

  it('shows placeholders while the first page loads', async () => {
    const release = holdResponse(network, 'get', '*/api/orders')
    await renderPage()

    await expect.element(paging()).toHaveTextContent('Page 0/0 · 0 of 0 orders')
    expect(orderList().getByRole('row', {includeHidden: true}).elements()).toHaveLength(4)
    expect(orderRows().elements()).toHaveLength(0)
    await expect.element(refreshButton()).toHaveTextContent('Refreshing...')
    await expect.element(refreshButton()).toBeDisabled()
    await expect.element(page.getByText('Loading more orders...')).not.toBeInTheDocument()
    release()
  })

  it('shows the orders as the user reads them', async () => {
    backend.seed({orders: [
      makeOrderRecord({id: '1', user: '2', sum: 1234.5, paymentStatus: 'paid', fulfillmentStatus: 'pending'}),
      makeOrderRecord({id: '2', user: 'unknown'}),
    ]})
    await renderPage()

    const row = orderRow('Chmykh Zhvykh')
    await expect.poll(() => cells(row)).toEqual(['Chmykh Zhvykh', '2023-11-12, 08:12', '$1,234.50', 'paid', 'pending', ''])
    await expect.element(row.getByText('paid')).toHaveClass(/bg-green-/)
    await expect.element(row.getByText('pending')).toHaveClass(/bg-yellow-/)
    expect(cells(orderRows().nth(1))).toEqual(['', '2023-11-12, 08:12', '$120.50', 'unpaid', 'pending', ''])
    await expect.element(paging()).toHaveTextContent('Page 1/1 · 2 of 2 orders')
    await expect.element(refreshButton()).toHaveTextContent('Refresh orders')
    await expect.element(refreshButton()).toBeEnabled()
  })

  it('shows why the first page failed to load', async () => {
    network.use(http.get('*/api/orders', () =>
      HttpResponse.json({message: 'Order list is unavailable', code: 'unavailable'}, {status: 503})))
    await renderPage()

    await expect.element(orderList().getByRole('alert'))
      .toHaveTextContent('Failed to load orders: Order list is unavailable (unavailable)')
    await expect.element(orderList().getByRole('table')).not.toBeInTheDocument()
  })

  it('shows a failure without a code as its message', async () => {
    network.use(http.get('*/api/orders', () => HttpResponse.json({message: 'Oj vej'}, {status: 500})))
    await renderPage()
    await expect.element(orderList().getByRole('alert')).toHaveTextContent('Failed to load orders: Oj vej')
  })

  describe('loading more', () => {
    // The first page of a small screen
    beforeEach(() => page.viewport(414, 400))

    const scrollToEnd = () => orderRows().last().element().scrollIntoView()
    // Pages after the first: from offset 5
    const nextPages = (respond: () => Promise<Response | void> | Response | void) =>
      network.use(http.get('*/api/orders', ({request}) => {
        if (new URL(request.url).searchParams.get('offset') !== '0') return respond()
      }))

    it('loads the next page as the end of the list comes into view', async () => {
      await renderPage()
      await expect.element(paging()).toHaveTextContent('Page 1/3 · 5 of 12 orders')

      scrollToEnd()
      await expect.element(paging()).toHaveTextContent('Page 2/3 · 10 of 12 orders')
      scrollToEnd()

      await expect.element(paging()).toHaveTextContent('Page 3/3 · 12 of 12 orders')
      expect(orderRows().elements()).toHaveLength(12)
    })

    it('tells it is loading more orders', async () => {
      const held = deferred()
      nextPages(() => held.promise)
      await renderPage()
      await expect.element(paging()).toMatchTextContent('Page 1/3')

      scrollToEnd()

      await expect.element(page.getByRole('status').getByText('Loading more orders...')).toBeVisible()
      held.resolve()
      await expect.element(page.getByText('Loading more orders...')).not.toBeInTheDocument()
      await expect.element(paging()).toMatchTextContent('Page 2/3')
    })

    it('notifies why more orders failed to load, keeping the orders shown', async () => {
      let failures = 0
      nextPages(() => {
        if (failures++) return
        return HttpResponse.json({message: 'Oj vej'}, {status: 500})
      })
      await renderPage()
      await expect.element(paging()).toMatchTextContent('Page 1/3')

      scrollToEnd()

      await expect.element(page.getByRole('alert').getByText('Oj vej')).toBeVisible()
      await expect.element(orderList().getByRole('alert')).not.toBeInTheDocument()
      expect(orderRows().elements().length).toBeGreaterThanOrEqual(5)
    })

    it('does not retry loading more while the end of the list stays in view, but once it is scrolled to again', async () => {
      const requests = recordRequests(network)
      let failing = true
      nextPages(() => {
        if (failing) return HttpResponse.json({message: 'Oj vej'}, {status: 500})
      })
      await renderPage()
      await expect.element(paging()).toMatchTextContent('Page 1/3')
      const loadingMore = () => requests.filter((request) => request.startsWith('GET /api/orders?offset=5')).length

      scrollToEnd()
      await expect.element(page.getByRole('alert').getByText('Oj vej')).toBeVisible()
      failing = false
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(loadingMore()).toBe(1)

      window.scrollTo(0, 0)
      await new Promise((resolve) => requestAnimationFrame(resolve))
      scrollToEnd()

      await expect.element(paging()).toMatchTextContent('Page 2/3')
      expect(loadingMore()).toBe(2)
    })
  })

  describe('refreshing', () => {
    it('loads the orders shown again', async () => {
      backend.seed({orders: makeOrderRecords(3)})
      await renderPage()
      await expect.element(paging()).toMatchTextContent('3 of 3 orders')
      backend.orders = [...backend.orders, ...makeOrderRecords(1, 4)]
      const release = holdResponse(network, 'get', '*/api/orders')

      await refreshButton().click()

      await expect.element(refreshButton()).toHaveTextContent('Refreshing...')
      await expect.element(refreshButton()).toBeDisabled()
      release()
      await expect.element(paging()).toHaveTextContent('Page 1/1 · 4 of 4 orders')
      await expect.element(refreshButton()).toHaveTextContent('Refresh orders')
    })
  })

  describe('opening an order', () => {
    it('goes to the order clicked', async () => {
      await renderPage()

      await orderRow('Chmykh Zhvykh').first().click()

      expect(kit.preloadCode).toHaveBeenCalledWith('/orders/[id]')
      expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/orders/2', {state: {openedInApp: true}, persistState: true})
    })

    it.each(['{Enter}', ' '])('goes to the order focused, by %j', async (key) => {
      await renderPage()
      await expect.element(orderRows().nth(2)).toBeVisible()

      orderRows().nth(2).element().focus()
      await userEvent.keyboard(key)

      expect(kit.goto).toHaveBeenCalledExactlyOnceWith('/orders/3', expect.anything())
    })

    it('ignores other keys', async () => {
      await renderPage()
      await expect.element(orderRows().nth(2)).toBeVisible()

      orderRows().nth(2).element().focus()
      await userEvent.keyboard('{Tab}')

      expect(kit.goto).not.toHaveBeenCalled()
    })

    it('notifies why it could not go to the order', async () => {
      kit.preloadCode.mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'))
      await renderPage()

      await orderRows().first().click()

      await expect.element(page.getByRole('alert').getByText('Failed to fetch dynamically imported module')).toBeVisible()
      expect(kit.goto).not.toHaveBeenCalled()
    })
  })

  describe('removing an order', () => {
    it('asks to confirm, as dangerous, without opening the order', async () => {
      await renderPage()

      await orderRow('Chmykh Zhvykh').first().getByRole('button', {name: 'Delete order'}).click()

      await expect.element(dialog()).toHaveAccessibleDescription('Are you sure you want to remove this order?')
      await expect.element(dialog().getByRole('button', {name: 'Confirm'})).toHaveClass(/bg-red-/)
      expect(kit.goto).not.toHaveBeenCalled()
    })

    it('shows the order as being updated, then removes it', async () => {
      backend.seed({orders: makeOrderRecords(3)})
      await renderPage()
      const release = holdResponse(network, 'delete', '*/api/orders/:id')

      await orderRows().nth(1).getByRole('button', {name: 'Delete order'}).click()
      await dialog().getByRole('button', {name: 'Confirm'}).click()

      const updatingRow = orderRow('Chmykh Zhvykh')
      await expect.element(updatingRow.getByRole('status', {name: 'Updating order'})).toBeVisible()
      await expect.element(updatingRow).toHaveAttribute('aria-busy', 'true')
      await expect.element(updatingRow).toHaveClass(/pointer-events-none/)
      release()
      await expect.element(updatingRow).not.toBeInTheDocument()
      await expect.element(paging()).toHaveTextContent('Page 1/1 · 2 of 2 orders')
    })

    it('keeps the order, when cancelled', async () => {
      backend.seed({orders: makeOrderRecords(3)})
      await renderPage()

      await orderRows().first().getByRole('button', {name: 'Delete order'}).click()
      await dialog().getByRole('button', {name: 'Cancel'}).click()

      await expect.element(dialog()).not.toBeInTheDocument()
      expect(orderRows().elements()).toHaveLength(3)
    })

    it('does not open an order being updated', async () => {
      backend.seed({orders: makeOrderRecords(3)})
      await renderPage()
      const release = holdResponse(network, 'delete', '*/api/orders/:id')
      await orderRows().first().getByRole('button', {name: 'Delete order'}).click()
      await dialog().getByRole('button', {name: 'Confirm'}).click()
      await expect.element(orderRows().first()).toHaveAttribute('aria-busy', 'true')

      orderRows().first().element().focus()
      await userEvent.keyboard('{Enter}')

      expect(kit.goto).not.toHaveBeenCalled()
      release()
    })
  })
})
