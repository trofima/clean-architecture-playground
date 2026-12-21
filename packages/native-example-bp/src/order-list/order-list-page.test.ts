import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {html} from 'lit'
import {ApiError} from '../api/api-error.js'
import {
  hold, makeFakeServices, makeOrderRecord, makeOrderRecords, makeUser, settle, type FakeServices,
} from '../../test/fixtures.js'
import type {OrderListPage} from './order-list-page.js'
import './order-list-page.js'

describe('<order-list-page>', () => {
  let services: FakeServices
  let element: OrderListPage

  const viewport = {width: window.innerWidth, height: window.innerHeight}

  // Tall enough for the end of the first page to be in view, so the next one loads by itself
  beforeEach(async () => {
    services = makeFakeServices()
    await page.viewport(viewport.width, 1000)
  })

  afterEach(async () => {
    window.scrollTo(0, 0)
    await page.viewport(viewport.width, viewport.height)
  })

  const mount = async () => {
    const {container} = page.render(html`<order-list-page .services=${services}></order-list-page>`)
    element = container.querySelector('order-list-page')!
    await element.updateComplete
    return element
  }

  // The server's list: pages are cut from it as asked
  const serve = (orders: ReturnType<typeof makeOrderRecord>[], total = orders.length) =>
    services.backend.listOrders.mockImplementation(async ({offset, limit}) => ({list: orders.slice(offset, offset + limit), total}))

  const shadow = () => element.shadowRoot!
  const listed = () => [...shadow().querySelectorAll('li[aria-label]')].map((row) => row.getAttribute('aria-label')!.slice('Order '.length))
  const skeletonRows = () => shadow().querySelectorAll('li.skeleton').length
  const paging = () => shadow().querySelector('[data-testid=paging]')!.textContent!.replace(/\s+/g, ' ').trim()
  const row = (id: string) => page.getByRole('button', {name: `Order ${id}`, exact: true})
  const deleteButton = (id: string) => row(id).getByRole('button', {name: 'Delete order'})
  const refreshButton = () => page.getByRole('button', {name: /Refresh/})
  const alert = () => page.getByRole('alert')
  const signalOf = (call: number) => services.backend.listOrders.mock.calls[call][1]!.signal!





  describe('loading', () => {
    it('shows skeleton rows and a busy refresh button while the first page loads', async () => {
      const firstPage = hold(services.backend.listOrders)
      await mount()

      expect(skeletonRows()).toBe(3)
      await expect.element(refreshButton()).toHaveAccessibleName('Refreshing...')
      await expect.element(refreshButton()).toBeDisabled()

      firstPage.resolve({list: [], total: 0})
      await expect.element(refreshButton()).toHaveAccessibleName('Refresh orders')
      await expect.element(refreshButton()).toBeEnabled()
      expect(skeletonRows()).toBe(0)
    })

    it('requests the first page of 5 orders', async () => {
      await mount()

      expect(services.backend.listOrders).toHaveBeenCalledExactlyOnceWith({offset: 0, limit: 5}, expect.anything())
    })

    it('shows an empty list', async () => {
      await mount()

      await expect.poll(paging).toBe('Page 0/0 · 0 of 0')
      expect(listed()).toEqual([])
      await expect.element(alert()).not.toBeInTheDocument()
    })

    it('lists the loaded orders with their users, dates, sums and statuses', async () => {
      serve([
        makeOrderRecord({id: '1', user: 'u1', createdDate: '2023-11-12T08:12:01.010Z', sum: 1.125, paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrderRecord({id: '2', user: 'u2', createdDate: '2024-12-24T17:57:03.444Z', sum: 5.6, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ])
      services.backend.getUsers.mockResolvedValue([makeUser({id: 'u1', name: 'Ada'}), makeUser({id: 'u2', name: 'Alan'})])
      await mount()

      await expect.element(row('1')).toMatchTextContent(/Ada\s+Nov 12, 2023, 8:12 AM\s+\$1\.13\s+unpaid\s+pending/)
      await expect.element(row('2')).toMatchTextContent(/Alan\s+Dec 24, 2024, 5:57 PM\s+\$5\.60\s+paid\s+fulfilled/)
      expect(listed()).toEqual(['1', '2'])
      expect(paging()).toBe('Page 1/1 · 2 of 2')
    })

    it('shows done statuses as success and pending ones as warning', async () => {
      serve([
        makeOrderRecord({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrderRecord({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ])
      await mount()
      await expect.poll(listed).toEqual(['1', '2'])

      const variants = (id: string) => [...row(id).element().querySelectorAll('wa-badge')].map((badge) => badge.getAttribute('variant'))
      expect(variants('1')).toEqual(['warning', 'warning'])
      expect(variants('2')).toEqual(['success', 'success'])
    })

    it('requests the users of a page once each', async () => {
      serve([makeOrderRecord({id: '1', user: 'u1'}), makeOrderRecord({id: '2', user: 'u1'}), makeOrderRecord({id: '3', user: 'u2'})])
      await mount()

      await expect.poll(listed).toEqual(['1', '2', '3'])
      expect(services.backend.getUsers).toHaveBeenCalledExactlyOnceWith(['u1', 'u2'], expect.anything())
    })

    it('requests no users for an empty page', async () => {
      await mount()
      await expect.poll(paging).toBe('Page 0/0 · 0 of 0')

      expect(services.backend.getUsers).not.toHaveBeenCalled()
    })

    it('shows no user name, when the user is missing', async () => {
      serve([makeOrderRecord({id: '1', user: 'gone', sum: 2})])
      services.backend.getUsers.mockResolvedValue([])
      await mount()

      await expect.element(row('1')).toMatchTextContent(/^\s*Jan 1, 2024/)
    })

    it.each([
      [{message: 'Oj vej', code: '001'}, 'Oj vej (001)'],
      [{message: 'Oj vavoj'}, 'Oj vavoj'],
    ] as [{message: string, code?: string}, string][])('shows the failure to load an empty list: %o', async ({message, code}, description) => {
      services.backend.listOrders.mockRejectedValue(new ApiError(message, code))
      await mount()

      await expect.element(alert()).toHaveTextContent(`Failed to load orders ${description}`)
      expect(services.notifier.showError).not.toHaveBeenCalled()
      await expect.element(refreshButton()).toBeEnabled()
    })

    it.each([
      {
        page: {list: [], total: -1},
        users: [],
        message: 'Invalid order page record: has invalid fields: total (invalid-record)',
      }, {
        page: {list: makeOrderRecords('1', '2'), total: 1},
        users: [],
        message: 'Invalid order page record: total is less than list length (invalid-record)',
      }, {
        page: {list: [{...makeOrderRecord(), sum: -1}], total: 1},
        users: [],
        message: 'Invalid order record: has invalid fields: sum (invalid-record)',
      }, {
        page: {list: [makeOrderRecord()], total: 1},
        users: [{...makeUser(), name: null}],
        message: 'Invalid user record: has invalid fields: name (invalid-record)',
      }, {
        page: {list: [makeOrderRecord()], total: 1},
        users: undefined,
        message: 'Invalid user records: is not a list (invalid-record)',
      },
    ])('shows the failure, when the server answers invalid data: $message', async ({page: answer, users, message}) => {
      services.backend.listOrders.mockResolvedValue(answer)
      services.backend.getUsers.mockResolvedValue(users)
      await mount()

      await expect.element(alert()).toHaveTextContent(`Failed to load orders ${message}`)
    })

    it('hides the failure, when loading again', async () => {
      services.backend.listOrders.mockRejectedValueOnce(new ApiError('Oj vej', '001'))
      await mount()
      await expect.element(alert()).toBeVisible()
      const reload = hold(services.backend.listOrders)

      await refreshButton().click()

      await expect.element(alert()).not.toBeInTheDocument()
      expect(skeletonRows()).toBe(3)
      reload.resolve({list: makeOrderRecords('1'), total: 1})
      await expect.poll(listed).toEqual(['1'])
    })

    it('notifies of a failure to load more, keeping the listed orders', async () => {
      serve(makeOrderRecords('1', '2', '3', '4', '5'), 7)
      services.backend.listOrders.mockImplementationOnce(async () => ({list: makeOrderRecords('1', '2', '3', '4', '5'), total: 7}))
        .mockRejectedValueOnce(new ApiError('Oj vej', '001'))
      await mount()

      await expect.poll(() => services.notifier.showError.mock.calls).toEqual([['Oj vej']])
      expect(listed()).toEqual(['1', '2', '3', '4', '5'])
      await expect.element(alert()).not.toBeInTheDocument()
      await expect.element(refreshButton()).toBeEnabled()
    })
  })

  describe('infinite scroll', () => {
    const orders = makeOrderRecords('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11')

    it('loads the next page, when the end of the list comes into view', async () => {
      serve(orders)
      await mount()
      // The first pages fill the viewport: the end of the list is in view until then
      await expect.poll(listed).toHaveLength(10)
      await settle()
      expect(services.backend.listOrders).toHaveBeenCalledTimes(2)

      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.poll(listed).toEqual(orders.map(({id}) => id))
      expect(services.backend.listOrders.mock.calls.map(([query]) => query)).toEqual([
        {offset: 0, limit: 5}, {offset: 5, limit: 5}, {offset: 10, limit: 5},
      ])
      expect(paging()).toBe('Page 3/3 · 11 of 11')
    })

    it('shows the listed orders and loading more, while loading the next page', async () => {
      serve(orders)
      services.backend.listOrders.mockImplementationOnce(async () => ({list: orders.slice(0, 5), total: 11}))
      const nextPage = hold(services.backend.listOrders)
      await mount()

      await expect.element(page.getByText('Loading more orders...')).toBeVisible()
      await expect.element(refreshButton()).toHaveAccessibleName('Refresh orders')
      await expect.element(refreshButton()).toBeDisabled()
      expect(listed()).toEqual(['1', '2', '3', '4', '5'])
      expect(skeletonRows()).toBe(0)
      expect(paging()).toBe('Page 1/3 · 5 of 11')

      nextPage.resolve({list: [], total: 5})
      await expect.element(page.getByText('Loading more orders...')).not.toBeInTheDocument()
    })

    it('loads nothing more, while loading', async () => {
      services.backend.listOrders.mockImplementationOnce(async () => ({list: orders.slice(0, 5), total: 11}))
      const nextPage = hold(services.backend.listOrders)
      await mount()
      await expect.poll(() => services.backend.listOrders.mock.calls.length).toBe(2)

      await settle()
      await element.updateComplete

      expect(services.backend.listOrders).toHaveBeenCalledTimes(2)
      nextPage.resolve({list: [], total: 5})
    })

    it('loads nothing more, when all orders are listed', async () => {
      serve(orders.slice(0, 3))
      await mount()
      await expect.poll(listed).toEqual(['1', '2', '3'])

      await settle()

      expect(services.backend.listOrders).toHaveBeenCalledOnce()
    })

    it('does not retry loading more while the end of the list stays in view, but once it is scrolled to again', async () => {
      serve(orders)
      services.backend.listOrders
        .mockImplementationOnce(async () => ({list: orders.slice(0, 5), total: 11}))
        .mockImplementationOnce(async () => ({list: orders.slice(5, 10), total: 11}))
        .mockRejectedValueOnce(new ApiError('Oj vej'))
      await mount()
      await expect.poll(listed).toHaveLength(10)

      window.scrollTo(0, document.documentElement.scrollHeight)
      await expect.poll(() => services.notifier.showError.mock.calls).toEqual([['Oj vej']])
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(services.backend.listOrders).toHaveBeenCalledTimes(3)

      window.scrollTo(0, 0)
      await new Promise((resolve) => requestAnimationFrame(resolve))
      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.poll(listed).toEqual(orders.map(({id}) => id))
      expect(services.backend.listOrders).toHaveBeenCalledTimes(4)
    })

    it('loads nothing more after a failure', async () => {
      services.backend.listOrders.mockRejectedValue(new ApiError('Oj vej'))
      await mount()
      await expect.element(alert()).toBeVisible()

      await settle()

      expect(services.backend.listOrders).toHaveBeenCalledOnce()
    })
  })

  describe('refreshing', () => {
    it('reloads all listed orders, at least a page', async () => {
      serve(makeOrderRecords('1', '2', '3', '4', '5', '6', '7'))
      await mount()
      await expect.poll(listed).toHaveLength(7)
      serve([makeOrderRecord({id: '1', paymentStatus: 'paid'}), ...makeOrderRecords('3', '4')])

      await refreshButton().click()

      await expect.poll(listed).toEqual(['1', '3', '4'])
      expect(services.backend.listOrders).toHaveBeenLastCalledWith({offset: 0, limit: 7}, expect.anything())
      await expect.element(row('1')).toMatchTextContent(/paid/)
      expect(paging()).toBe('Page 1/1 · 3 of 3')
    })

    it('refreshes an empty list with the first page', async () => {
      await mount()
      await expect.poll(paging).toBe('Page 0/0 · 0 of 0')
      serve(makeOrderRecords('1', '2'))

      await refreshButton().click()

      await expect.poll(listed).toEqual(['1', '2'])
      expect(services.backend.listOrders).toHaveBeenLastCalledWith({offset: 0, limit: 5}, expect.anything())
    })

    it('continues after the refreshed orders, when loading more', async () => {
      serve(makeOrderRecords('1', '2', '3'))
      await mount()
      await expect.poll(listed).toEqual(['1', '2', '3'])
      serve(makeOrderRecords('a', 'b', 'c', 'd', 'e', 'f', 'g'))

      await refreshButton().click()

      await expect.poll(listed).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g'])
      expect(services.backend.listOrders.mock.calls.slice(1).map(([query]) => query)).toEqual([
        {offset: 0, limit: 5}, {offset: 5, limit: 5},
      ])
    })

    it('passes one abort signal to both requests of a page', async () => {
      serve(makeOrderRecords('1'))
      await mount()
      await expect.poll(listed).toEqual(['1'])

      const ordersSignal = signalOf(0)
      expect(ordersSignal).toBeInstanceOf(AbortSignal)
      expect(services.backend.getUsers.mock.calls[0][1]!.signal).toBe(ordersSignal)
      expect(ordersSignal.aborted).toBe(false)
    })

    it.each(['first page', 'next page'])('drops the %s load in progress', async (load) => {
      if (load === 'next page')
        services.backend.listOrders.mockImplementationOnce(async () => ({list: makeOrderRecords('1', '2', '3', '4', '5'), total: 10}))
      const dropped = hold(services.backend.listOrders)
      await mount()
      const droppedCall = load === 'next page' ? 1 : 0
      await expect.poll(() => services.backend.listOrders.mock.calls.length).toBe(droppedCall + 1)

      void element.refresh()

      expect(signalOf(droppedCall).aborted).toBe(true)
      expect(signalOf(droppedCall + 1).aborted).toBe(false)
      dropped.resolve({list: [], total: 0})
    })

    describe('ignoring the dropped load', () => {
      const setupLoadingMore = async () => {
        services.backend.listOrders.mockImplementationOnce(async () => ({list: makeOrderRecords('1', '2', '3', '4', '5'), total: 10}))
        const stale = hold(services.backend.listOrders)
        await mount()
        await expect.poll(() => services.backend.listOrders.mock.calls.length).toBe(2)
        return stale
      }

      it('when its page arrives after the refreshed one', async () => {
        const stale = await setupLoadingMore()
        const refreshed = hold(services.backend.listOrders)

        const refreshing = element.refresh()
        refreshed.resolve({list: makeOrderRecords('r1', 'r2', 'r3', 'r4', 'r5'), total: 5})
        await refreshing
        stale.resolve({list: makeOrderRecords('stale'), total: 10})
        await settle()

        await expect.poll(listed).toEqual(['r1', 'r2', 'r3', 'r4', 'r5'])
        expect(paging()).toBe('Page 1/1 · 5 of 5')
        await expect.element(refreshButton()).toHaveAccessibleName('Refresh orders')
      })

      it('when its page arrives before the refreshed one', async () => {
        const stale = await setupLoadingMore()
        const refreshed = hold(services.backend.listOrders)

        const refreshing = element.refresh()
        stale.resolve({list: makeOrderRecords('stale'), total: 10})
        await settle()

        expect(listed()).toEqual(['1', '2', '3', '4', '5'])
        await expect.element(refreshButton()).toHaveAccessibleName('Refreshing...')

        refreshed.resolve({list: makeOrderRecords('r1', 'r2', 'r3', 'r4', 'r5'), total: 5})
        await refreshing
        await expect.poll(listed).toEqual(['r1', 'r2', 'r3', 'r4', 'r5'])
        await expect.element(refreshButton()).toHaveAccessibleName('Refresh orders')
      })

      it('when refreshed while its users load', async () => {
        services.backend.listOrders.mockImplementationOnce(async () => ({list: makeOrderRecords('1', '2', '3', '4', '5'), total: 10}))
        await mount()
        await expect.poll(listed).toHaveLength(5)
        const staleUsers = hold(services.backend.getUsers)
        services.backend.listOrders.mockResolvedValueOnce({list: makeOrderRecords('stale'), total: 10})
        await expect.poll(() => services.backend.getUsers.mock.calls.length).toBe(2)
        const refreshed = hold(services.backend.listOrders)

        const refreshing = element.refresh()
        staleUsers.resolve([])
        await settle()
        expect(listed()).toEqual(['1', '2', '3', '4', '5'])

        refreshed.resolve({list: makeOrderRecords('refreshed'), total: 1})
        await refreshing
        await expect.poll(listed).toEqual(['refreshed'])
      })

      it('when it fails', async () => {
        const stale = await setupLoadingMore()
        const refreshed = hold(services.backend.listOrders)

        void element.refresh()
        stale.reject(new ApiError('Oj vej', '001'))
        await settle()

        expect(services.notifier.showError).not.toHaveBeenCalled()
        await expect.element(alert()).not.toBeInTheDocument()
        await expect.element(refreshButton()).toHaveAccessibleName('Refreshing...')
        refreshed.resolve({list: [], total: 0})
      })
    })
  })

  describe('opening an order', () => {
    beforeEach(() => {
      serve(makeOrderRecords('1', '2'))
    })

    it('opens the clicked order', async () => {
      await mount()

      await row('1').click()
      expect(services.navigation.openOrder).toHaveBeenLastCalledWith('1')

      await row('2').click()
      expect(services.navigation.openOrder).toHaveBeenLastCalledWith('2')
    })

    it.each(['{Enter}', ' '])('opens the focused order on %s', async (key) => {
      await mount()
      await expect.element(row('2')).toBeVisible()

      row('2').element().focus()
      await userEvent.keyboard(key)

      expect(services.navigation.openOrder).toHaveBeenCalledExactlyOnceWith('2')
    })

    it('ignores other keys', async () => {
      await mount()
      await expect.element(row('2')).toBeVisible()

      row('2').element().focus()
      await userEvent.keyboard('a')

      expect(services.navigation.openOrder).not.toHaveBeenCalled()
    })

    it('opens nothing, when deleting', async () => {
      await mount()

      await deleteButton('1').click()

      expect(services.navigation.openOrder).not.toHaveBeenCalled()
    })

    it('notifies of a failure to open', async () => {
      await mount()

      services.navigation.openOrder.mockRejectedValueOnce(new Error('Oj vej'))
      await row('1').click()
      expect(services.notifier.showError).toHaveBeenLastCalledWith('Oj vej')

      services.navigation.openOrder.mockRejectedValueOnce(new Error('Oj vavoj'))
      await row('1').click()
      expect(services.notifier.showError).toHaveBeenLastCalledWith('Oj vavoj')
    })

    it('opens no order, which is being removed', async () => {
      hold(services.backend.removeOrder)
      await mount()
      await deleteButton('1').click()
      await expect.element(row('1')).toHaveAttribute('aria-disabled', 'true')

      const removedRow = row('1').element() as HTMLElement
      removedRow.click()
      await settle()

      expect(services.navigation.openOrder).not.toHaveBeenCalled()
    })
  })

  describe('removing an order', () => {
    it('asks to confirm the removal', async () => {
      serve(makeOrderRecords('1'))
      await mount()

      await deleteButton('1').click()

      expect(services.notifier.confirm).toHaveBeenCalledExactlyOnceWith('Are you sure you want to remove this order?', {variant: 'danger'})
    })

    it('removes the order, when confirmed', async () => {
      serve(makeOrderRecords('1', '2'), 2)
      await mount()

      await deleteButton('1').click()

      expect(services.backend.removeOrder).toHaveBeenCalledExactlyOnceWith('1')
      await expect.poll(listed).toEqual(['2'])
      expect(paging()).toBe('Page 1/1 · 1 of 1')

      await deleteButton('2').click()

      expect(services.backend.removeOrder).toHaveBeenLastCalledWith('2')
      await expect.poll(listed).toEqual([])
      expect(paging()).toBe('Page 0/0 · 0 of 0')
    })

    it('disables orders while they are being removed', async () => {
      serve(makeOrderRecords('1', '2', '3'))
      const removals = [hold(services.backend.removeOrder), hold(services.backend.removeOrder)]
      await mount()

      await deleteButton('1').click()
      await deleteButton('2').click()

      await expect.element(row('1')).toHaveAttribute('aria-disabled', 'true')
      await expect.element(row('2')).toHaveAttribute('aria-disabled', 'true')
      await expect.element(row('3')).toHaveAttribute('aria-disabled', 'false')
      await expect.element(deleteButton('1')).toBeDisabled()
      expect(services.backend.removeOrder).toHaveBeenCalledTimes(2)
      removals.forEach((removal) => removal.resolve(undefined))
      await expect.poll(listed).toEqual(['3'])
    })

    it('removes no order, which is being removed', async () => {
      serve(makeOrderRecords('1'))
      const removal = hold(services.backend.removeOrder)
      await mount()
      await deleteButton('1').click()
      await expect.element(deleteButton('1')).toBeDisabled()

      deleteButton('1').element().dispatchEvent(new MouseEvent('click', {bubbles: true, composed: true}))
      await settle()

      expect(services.notifier.confirm).toHaveBeenCalledOnce()
      expect(services.backend.removeOrder).toHaveBeenCalledOnce()
      removal.resolve(undefined)
    })

    it('loads the next page after the remaining orders', async () => {
      const orders = makeOrderRecords('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12')
      serve(orders)
      await mount()
      await expect.poll(listed).toHaveLength(10)
      await deleteButton('1').click()
      await expect.poll(listed).toHaveLength(9)
      services.backend.listOrders.mockClear()

      window.scrollTo(0, document.documentElement.scrollHeight)

      await expect.poll(() => services.backend.listOrders.mock.calls[0]?.[0]).toEqual({offset: 9, limit: 5})
    })

    it('keeps the order, when the removal is not confirmed', async () => {
      serve(makeOrderRecords('1'))
      services.notifier.confirm.mockResolvedValue(false)
      await mount()

      await deleteButton('1').click()
      await settle()

      expect(services.backend.removeOrder).not.toHaveBeenCalled()
      expect(listed()).toEqual(['1'])
      await expect.element(row('1')).toHaveAttribute('aria-disabled', 'false')
    })

    it('keeps the order and notifies, when the server fails to remove it', async () => {
      serve(makeOrderRecords('1'))
      await mount()

      services.backend.removeOrder.mockRejectedValueOnce(new ApiError('Oj vej', '001'))
      await deleteButton('1').click()
      await expect.poll(() => services.notifier.showError.mock.lastCall).toEqual(['Oj vej'])
      expect(listed()).toEqual(['1'])
      await expect.element(row('1')).toHaveAttribute('aria-disabled', 'false')

      services.backend.removeOrder.mockRejectedValueOnce(new ApiError('Oj vavoj', '100'))
      await deleteButton('1').click()
      await expect.poll(() => services.notifier.showError.mock.lastCall).toEqual(['Oj vavoj'])
    })

    describe('when the list is refreshed meanwhile', () => {
      beforeEach(() => {
        services.backend.listOrders.mockResolvedValueOnce({list: makeOrderRecords('1'), total: 1})
      })

      it('removes no order, which is no longer listed after confirming', async () => {
        const confirmation = hold(services.notifier.confirm)
        await mount()
        await deleteButton('1').click()

        await element.refresh()
        confirmation.resolve(true)
        await settle()

        expect(services.backend.removeOrder).not.toHaveBeenCalled()
        expect(services.notifier.showError).not.toHaveBeenCalled()
        expect(listed()).toEqual([])
      })

      it('keeps the refreshed list, when the removal succeeds', async () => {
        const removal = hold(services.backend.removeOrder)
        await mount()
        await deleteButton('1').click()
        services.backend.listOrders.mockResolvedValueOnce({list: makeOrderRecords('2'), total: 1})

        await element.refresh()
        removal.resolve(undefined)
        await settle()

        expect(services.backend.removeOrder).toHaveBeenCalledExactlyOnceWith('1')
        expect(services.notifier.showError).not.toHaveBeenCalled()
        expect(listed()).toEqual(['2'])
        expect(paging()).toBe('Page 1/1 · 1 of 1')
      })

      it('keeps the refreshed list and notifies, when the removal fails', async () => {
        const removal = hold(services.backend.removeOrder)
        await mount()
        await deleteButton('1').click()
        services.backend.listOrders.mockResolvedValueOnce({list: makeOrderRecords('2'), total: 1})

        await element.refresh()
        removal.reject(new ApiError('Oj vej', '001'))
        await settle()

        expect(services.notifier.showError).toHaveBeenCalledExactlyOnceWith('Oj vej')
        expect(listed()).toEqual(['2'])
        await expect.element(row('2')).toHaveAttribute('aria-disabled', 'false')
      })
    })
  })

  describe('saved orders', () => {
    const listedOrder = makeOrderRecord({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})

    beforeEach(() => {
      serve([listedOrder, makeOrderRecord({id: '2', paymentStatus: 'unpaid'})])
    })

    it('shows the saved statuses of a listed order', async () => {
      await mount()
      await expect.poll(listed).toEqual(['1', '2'])

      services.orderEvents.orderSaved({...listedOrder, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

      await expect.element(row('1')).toMatchTextContent(/paid\s+fulfilled/)
      await expect.element(row('2')).toMatchTextContent(/unpaid\s+pending/)
    })

    it('ignores an order, which is not listed', async () => {
      await mount()
      await expect.poll(listed).toEqual(['1', '2'])

      services.orderEvents.orderSaved(makeOrderRecord({id: 'notListed', paymentStatus: 'paid'}))
      await element.updateComplete

      expect(listed()).toEqual(['1', '2'])
      expect(services.notifier.showError).not.toHaveBeenCalled()
    })

    it('ignores an order, which is being removed', async () => {
      const removal = hold(services.backend.removeOrder)
      await mount()
      await deleteButton('1').click()

      services.orderEvents.orderSaved({...listedOrder, paymentStatus: 'paid'})
      await element.updateComplete

      await expect.element(row('1')).toMatchTextContent(/unpaid/)
      expect(services.notifier.showError).not.toHaveBeenCalled()
      removal.resolve(undefined)
    })
  })

  describe('disconnecting', () => {
    it('ignores the page, which arrives after the element is removed', async () => {
      const firstPage = hold(services.backend.listOrders)
      await mount()

      element.remove()
      firstPage.resolve({list: makeOrderRecords('1'), total: 1})
      await settle()

      expect(signalOf(0).aborted).toBe(true)
      expect(services.backend.getUsers).not.toHaveBeenCalled()
      expect(listed()).toEqual([])
    })

    it('stops showing saved orders', async () => {
      serve([makeOrderRecord({id: '1', paymentStatus: 'unpaid'})])
      await mount()
      await expect.poll(listed).toEqual(['1'])

      element.remove()
      services.orderEvents.orderSaved(makeOrderRecord({id: '1', paymentStatus: 'paid'}))
      await element.updateComplete

      expect(shadow().querySelector('li[aria-label="Order 1"]')!.textContent).toMatch(/unpaid/)
    })

    it('loads the list anew, when connected again', async () => {
      serve(makeOrderRecords('1'))
      const {container} = page.render(html`<order-list-page .services=${services}></order-list-page>`)
      element = container.querySelector('order-list-page')!
      await expect.poll(listed).toEqual(['1'])
      serve(makeOrderRecords('2'))

      element.remove()
      container.append(element)

      await expect.poll(listed).toEqual(['2'])
      expect(services.backend.listOrders).toHaveBeenCalledTimes(2)
    })
  })
})
