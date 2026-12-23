import {createPinia} from 'pinia'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {QueryClient, VueQueryPlugin} from '@tanstack/vue-query'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import App from '@/App.vue'
import {createMemoryHistory, makeAppRouter} from '@/router'
import {
  createDeferred,
  makeOrder,
  makeOrdersApi,
  makeOrderSummary,
  makePage,
  type MockOrdersApi,
} from '@/testing/fixtures'
import type {OrderSummary, Page} from '../data-access/order'
import {HttpApiError} from '../data-access/orders-api'
import {ORDERS_API, orderKeys} from '../data-access/queries'

describe('OrderListPage', () => {
  afterEach(() => vi.restoreAllMocks())

  const renderList = async (apiOverrides?: Partial<MockOrdersApi>) => {
    const api = makeOrdersApi(apiOverrides)
    const router = makeAppRouter(createMemoryHistory())
    await router.push('/')
    await router.isReady()
    const pinia = createPinia()
    const queryClient = new QueryClient({
      defaultOptions: {queries: {retry: false, refetchOnWindowFocus: false}},
    })
    const screen = await render(App, {
      global: {
        plugins: [[PrimeVue, {theme: {preset: Aura}}], ToastService, pinia, [VueQueryPlugin, {queryClient}], router],
        provide: {[ORDERS_API as symbol]: api},
      },
    })
    return {api, router, pinia, queryClient, screen}
  }

  const orderRows = () => page.getByRole('region', {name: 'Order list'}).getByRole('rowgroup').nth(1).getByRole('row')
  const footer = () => page.getByRole('region', {name: 'Order list'}).element().querySelector('footer')!

  describe('loading & rendering', () => {
    it('sets document title and renders skeleton rows with disabled Refresh while first page loads', async () => {
      const firstPage = createDeferred<Page<OrderSummary>>()
      const {screen} = await renderList({
        listOrders: vi.fn().mockReturnValue(firstPage.promise),
      })

      await expect.element(page.getByRole('button', {name: 'Refreshing...'})).toBeDisabled()
      expect(document.title).toBe('Order List — Vue Example BP')
      expect(screen.container.querySelectorAll('tbody tr[aria-hidden="true"]').length).toBe(5)
      expect(screen.container.querySelector('[role="progressbar"]')).not.toBeNull()

      firstPage.resolve(makePage(['1']))
      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
      await expect.element(page.getByText('User 1')).toBeVisible()
    })

    it('renders orders with avatars, fallback initial, dates, sums, statuses, and footer', async () => {
      const orders: OrderSummary[] = [
        makeOrderSummary({
          id: '1',
          userName: 'evan Gutmann',
          createdDate: '2023-11-12T08:12:01.010Z',
          sum: 1234.5,
          paymentStatus: 'unpaid',
          fulfillmentStatus: 'pending',
        }),
        makeOrderSummary({
          id: '2',
          userName: undefined,
          createdDate: '2024-12-24T17:57:03.444Z',
          sum: 1.125,
          paymentStatus: 'paid',
          fulfillmentStatus: 'fulfilled',
        }),
      ]
      const nextPage = createDeferred<Page<OrderSummary>>()
      await renderList({
        listOrders: vi.fn()
          .mockResolvedValueOnce({total: 12, list: orders})
          .mockReturnValueOnce(nextPage.promise),
      })

      await expect.element(page.getByText('evan Gutmann')).toBeVisible()
      const firstRow = orderRows().nth(0)
      const secondRow = orderRows().nth(1)

      await expect.element(firstRow).toMatchTextContent('E')
      await expect.element(firstRow).toMatchTextContent('Order #1')
      await expect.element(firstRow).toMatchTextContent('2023-11-12, 08:12')
      await expect.element(firstRow).toMatchTextContent('$1,234.50')
      await expect.element(firstRow).toMatchTextContent('unpaid')
      await expect.element(firstRow).toMatchTextContent('pending')

      await expect.element(secondRow).toMatchTextContent('?')
      await expect.element(secondRow).toMatchTextContent('Order #2')
      await expect.element(secondRow).toMatchTextContent('2024-12-24, 17:57')
      await expect.element(secondRow).toMatchTextContent('$1.13')
      await expect.element(secondRow).toMatchTextContent('paid')
      await expect.element(secondRow).toMatchTextContent('fulfilled')

      expect(footer().textContent).toContain('Page 1/2')
      expect(footer().textContent).toContain('2 of 12')
      nextPage.resolve(makePage([], 12))
    })

    it('renders empty state cleanly with 0/0 paging and no error alert', async () => {
      await renderList({
        listOrders: vi.fn().mockResolvedValue({total: 0, list: []}),
      })

      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
      expect(footer().textContent).toContain('Page 0/0')
      expect(footer().textContent).toContain('0 of 0')
      await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
    })

    it.each([
      {error: new HttpApiError('Server down', 503, 'unavailable'), expected: 'Server down (unavailable)'},
      {error: new Error('Network error'), expected: 'Network error'},
    ])('shows full-page error message when initial load fails: $expected', async ({error, expected}) => {
      await renderList({
        listOrders: vi.fn().mockRejectedValue(error),
      })

      const alert = page.getByRole('alert')
      await expect.element(alert).toBeVisible()
      await expect.element(alert).toMatchTextContent('Failed to load orders')
      await expect.element(alert).toMatchTextContent(expected)
      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeEnabled()
    })
  })

  describe('refresh & infinite scroll', () => {
    it('refreshes orders when Refresh is clicked', async () => {
      const listOrders = vi.fn()
        .mockResolvedValueOnce({total: 1, list: [makeOrderSummary({id: '1', userName: 'Before'})]})
        .mockResolvedValueOnce({total: 1, list: [makeOrderSummary({id: '2', userName: 'After'})]})
      await renderList({listOrders})

      await expect.element(page.getByText('Before')).toBeVisible()
      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(page.getByText('After')).toBeVisible()
      await expect.element(page.getByText('Before')).not.toBeInTheDocument()
      expect(listOrders).toHaveBeenCalledTimes(2)
    })

    it('notifies error without hiding existing orders when refresh fails', async () => {
      const listOrders = vi.fn()
        .mockResolvedValueOnce({total: 1, list: [makeOrderSummary({id: '1', userName: 'Alice'})]})
        .mockRejectedValueOnce(new Error('Refresh failed'))
      await renderList({listOrders})

      await expect.element(page.getByText('Alice')).toBeVisible()
      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(page.getByText('Refresh failed')).toBeVisible()
      await expect.element(page.getByText('Alice')).toBeVisible()
    })

    it('loads the next page when the end of the list is scrolled to and shows Loading more status', async () => {
      const nextPage = createDeferred<Page<OrderSummary>>()
      const firstBatch = Array.from({length: 10}, (_, i) => String(i + 1))
      const listOrders = vi.fn()
        .mockResolvedValueOnce(makePage(firstBatch, 12))
        .mockReturnValueOnce(nextPage.promise)
      await renderList({listOrders})

      await expect.element(page.getByText('User 10')).toBeVisible()
      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.element(page.getByText('Loading more...')).toBeVisible()
      await expect.element(page.getByRole('button', {name: 'Refresh'})).toBeDisabled()
      nextPage.resolve(makePage(['11', '12'], 12))

      await expect.element(page.getByText('User 12')).toBeVisible()
      expect(footer().textContent).toContain('Page 2/2')
      expect(footer().textContent).toContain('12 of 12')
      expect(listOrders).toHaveBeenCalledTimes(2)
    })

    it('notifies error and keeps existing orders when loading more fails', async () => {
      const listOrders = vi.fn()
        .mockResolvedValueOnce(makePage(['1'], 2))
        .mockRejectedValueOnce(new Error('Next page failed'))
      await renderList({listOrders})

      await expect.element(page.getByText('User 1')).toBeVisible()
      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.element(page.getByText('Next page failed')).toBeVisible()
      await expect.element(page.getByText('User 1')).toBeVisible()
    })

    it('does not retry loading more while the end of the list stays in view, but once it is scrolled to again', async () => {
      const viewport = {width: window.innerWidth, height: window.innerHeight}
      await page.viewport(414, 500)
      const firstBatch = Array.from({length: 10}, (_, i) => String(i + 1))
      const secondBatch = Array.from({length: 10}, (_, i) => String(i + 11))
      const listOrders = vi.fn()
        .mockResolvedValueOnce(makePage(firstBatch, 30))
        .mockRejectedValueOnce(new Error('Next page failed'))
        .mockResolvedValueOnce(makePage(secondBatch, 30))
      await renderList({listOrders})
      await expect.element(page.getByText('User 10')).toBeVisible()

      window.scrollTo(0, document.documentElement.scrollHeight)
      await expect.element(page.getByText('Next page failed')).toBeVisible()
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(listOrders).toHaveBeenCalledTimes(2)

      window.scrollTo(0, 0)
      await new Promise((resolve) => requestAnimationFrame(resolve))
      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.element(page.getByText('User 20')).toBeInTheDocument()
      expect(listOrders).toHaveBeenCalledTimes(3)
      window.scrollTo(0, 0)
      await page.viewport(viewport.width, viewport.height)
    })

    it('shows the skeleton instead of the error while loading a failed list again', async () => {
      const retry = createDeferred<Page<OrderSummary>>()
      const listOrders = vi.fn()
        .mockRejectedValueOnce(new HttpApiError('Server down', 500, 'server-down'))
        .mockReturnValueOnce(retry.promise)
      const {screen} = await renderList({listOrders})
      await expect.element(page.getByText('Failed to load orders')).toBeVisible()

      await page.getByRole('button', {name: 'Refresh'}).click()

      await expect.element(page.getByRole('button', {name: 'Refreshing...'})).toBeDisabled()
      await expect.element(page.getByText('Failed to load orders')).not.toBeInTheDocument()
      expect(screen.container.querySelectorAll('tbody tr[aria-hidden="true"]').length).toBe(5)
      retry.resolve(makePage(['1']))
      await expect.element(page.getByText('User 1')).toBeVisible()
    })
  })

  describe('opening orders', () => {
    it('keeps the list and reports a failed navigation', async () => {
      const {router} = await renderList({listOrders: vi.fn().mockResolvedValue(makePage(['1']))})
      vi.spyOn(router, 'push').mockRejectedValueOnce('Cannot open order')
      await page.getByText('User 1').click()
      await expect.element(page.getByText('Cannot open order')).toBeVisible()
      expect(router.currentRoute.value.path).toBe('/')
    })

    it('reports an interrupted navigation when a second order wins the race', async () => {
      const {router} = await renderList({listOrders: vi.fn().mockResolvedValue(makePage(['1', '2']))})
      const guard = Promise.withResolvers<void>()
      const entered = Promise.withResolvers<void>()
      router.beforeEach(to => {
        if (to.params.id === '1') {
          entered.resolve()
          return guard.promise
        }
      })
      const first = router.push('/orders/1')
      await entered.promise
      await router.push('/orders/2')
      guard.resolve()
      const failure = await first
      expect(failure).toBeInstanceOf(Error)
      await expect.element(page.getByText((failure as Error).message)).toBeVisible()
      expect(router.currentRoute.value.path).toBe('/orders/2')
    })

    it('opens order on row click with inApp history state', async () => {
      const {router} = await renderList({
        listOrders: vi.fn().mockResolvedValue(makePage(['1', '2'])),
        getOrder: vi.fn().mockResolvedValue(makeOrder({id: '2'})),
      })

      await expect.element(page.getByText('User 2')).toBeVisible()
      await orderRows().nth(1).click()

      await expect.poll(() => router.currentRoute.value.fullPath).toBe('/orders/2')
      expect((router.options.history.state as {inApp?: boolean}).inApp).toBe(true)
    })

    it('opens order on Enter and Space keys and ignores other keys', async () => {
      const {router} = await renderList({
        listOrders: vi.fn().mockResolvedValue(makePage(['1', '2'])),
        getOrder: vi.fn().mockImplementation(async (id) => makeOrder({id})),
      })

      await expect.element(page.getByText('User 1')).toBeVisible()
      const firstRowEl = orderRows().nth(0).element() as HTMLElement
      firstRowEl.focus()
      await userEvent.keyboard('a')
      expect(router.currentRoute.value.fullPath).toBe('/')

      await userEvent.keyboard('{Enter}')
      await expect.poll(() => router.currentRoute.value.fullPath).toBe('/orders/1')

      await router.push('/')
      await expect.element(page.getByText('User 2')).toBeVisible()
      const secondRowEl = orderRows().nth(1).element() as HTMLElement
      secondRowEl.focus()
      await userEvent.keyboard(' ')
      await expect.poll(() => router.currentRoute.value.fullPath).toBe('/orders/2')
    })
  })

  describe('removing orders', () => {
    it.each(['{Enter}', ' '])('activates Delete with %j without opening the order', async key => {
      const {router} = await renderList({listOrders: vi.fn().mockResolvedValue(makePage(['1']))})
      const button = page.getByRole('button', {name: 'Delete order'})
      await expect.element(button).toBeVisible()
      const deleteButton = button.element() as HTMLButtonElement
      deleteButton.focus()
      await userEvent.keyboard(key)
      await expect.element(page.getByRole('alertdialog')).toBeVisible()
      expect(router.currentRoute.value.path).toBe('/')
      await page.getByRole('button', {name: 'Cancel'}).click()
    })

    it('does not delete an order that disappeared while awaiting confirmation', async () => {
      const {api, queryClient} = await renderList({listOrders: vi.fn().mockResolvedValue(makePage(['1']))})
      await page.getByRole('button', {name: 'Delete order'}).click()
      queryClient.setQueryData(orderKeys.list(), {pages: [makePage([])], pageParams: [{offset: 0, limit: 10}]})
      await page.getByRole('button', {name: 'Confirm'}).click()
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
      expect(api.removeOrder).not.toHaveBeenCalled()
    })

    it('asks for confirmation without opening the row and keeps the order when cancelled', async () => {
      const {api, router} = await renderList({
        listOrders: vi.fn().mockResolvedValue(makePage(['1', '2'])),
      })

      await expect.element(page.getByText('User 1')).toBeVisible()
      await orderRows().nth(0).getByRole('button', {name: 'Delete order'}).click()

      const dialog = page.getByRole('alertdialog', {name: 'Are you sure you want to remove this order?'})
      await expect.element(dialog).toBeVisible()
      await expect.element(dialog).toMatchTextContent('Are you sure you want to remove this order?')
      expect(router.currentRoute.value.fullPath).toBe('/')

      await dialog.getByRole('button', {name: 'Cancel'}).click()
      await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
      expect(api.removeOrder).not.toHaveBeenCalled()
      await expect.element(page.getByText('User 1')).toBeVisible()
    })

    it('shows removing progress, ignores clicks while removing, and removes order on success', async () => {
      const removal = createDeferred<void>()
      const {api, router} = await renderList({
        listOrders: vi.fn().mockResolvedValue(makePage(['1', '2'], 2)),
        removeOrder: vi.fn().mockReturnValue(removal.promise),
      })

      await expect.element(page.getByText('User 2')).toBeVisible()
      await orderRows().nth(1).getByRole('button', {name: 'Delete order'}).click()
      await page.getByRole('button', {name: 'Confirm'}).click()

      const secondRow = orderRows().nth(1)
      await expect.element(secondRow.getByRole('progressbar', {name: 'Removing order'})).toBeVisible()
      await expect.element(secondRow).toHaveAttribute('aria-busy', 'true')

      await expect.element(secondRow).not.toHaveAttribute('tabindex')
      await secondRow.click()
      expect(router.currentRoute.value.fullPath).toBe('/')

      removal.resolve(undefined)
      await expect.element(page.getByText('User 2')).not.toBeInTheDocument()
      expect(api.removeOrder).toHaveBeenCalledWith('2')
      expect(footer().textContent).toContain('1 of 1')
    })

    it('notifies error and keeps order when removal fails', async () => {
      await renderList({
        listOrders: vi.fn().mockResolvedValue(makePage(['1'], 1)),
        removeOrder: vi.fn().mockRejectedValue(new HttpApiError('Forbidden', 403)),
      })

      await expect.element(page.getByText('User 1')).toBeVisible()
      await orderRows().nth(0).getByRole('button', {name: 'Delete order'}).click()
      await page.getByRole('button', {name: 'Confirm'}).click()

      await expect.element(page.getByText('Forbidden')).toBeVisible()
      await expect.element(page.getByText('User 1')).toBeVisible()
    })
  })
})
