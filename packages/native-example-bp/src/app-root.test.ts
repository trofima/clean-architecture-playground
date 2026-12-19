import {afterEach, describe, expect, it, vi} from 'vitest'
import {page} from 'vitest/browser'
import {html} from 'lit'
import {ApiError} from './api/api-error.js'
import {ShopApi} from './api/shop-api.js'
import {OrderEvents} from './services/order-events.js'
import {Router} from './services/router.js'
import type {AppNotifier} from './services/notifier.js'
import {FakeNavigation} from '../test/fake-navigation.js'
import {makeFakeBackend, makeOrderRecord, makeUser} from '../test/fixtures.js'
import type {AppRoot} from './app-root.js'
import './services/notifier.js'
import './app-root.js'

// The whole app, as main.ts wires it, over a fake server and history
describe('<app-root>', () => {
  const orders = [
    makeOrderRecord({id: '1001', user: 'ada', paymentStatus: 'unpaid', fulfillmentStatus: 'pending', sum: 10}),
    makeOrderRecord({id: '1002', user: 'alan', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', sum: 20}),
  ]
  const users = [makeUser({id: 'ada', name: 'Ada Lovelace'}), makeUser({id: 'alan', name: 'Alan Turing'})]

  afterEach(() => {
    document.title = ''
  })

  const mountApp = async (path = '/', {entriesBefore = 0} = {}) => {
    const navigation = new FakeNavigation(path, {entriesBefore})
    const backend = makeShopBackend()
    const {container} = page.render(html`<app-notifier></app-notifier>`)
    const notifier = container.querySelector<AppNotifier>('app-notifier')!
    const app = document.createElement('app-root') as AppRoot
    app.services = {
      api: new ShopApi(backend),
      router: new Router(navigation.asNavigation()),
      notifier,
      orderEvents: new OrderEvents(),
    }
    container.append(app)
    await app.updateComplete
    return {navigation, backend}
  }

  // Answers at once from the orders and users above. The list shows what is saved or removed without asking again
  const makeShopBackend = () => {
    const backend = makeFakeBackend()
    backend.listOrders.mockImplementation(async ({offset, limit}) => ({list: orders.slice(offset, offset + limit), total: orders.length}))
    backend.getOrder.mockImplementation(async (id) => orders.find((order) => order.id === id))
    backend.getUser.mockImplementation(async (id) => users.find((user) => user.id === id))
    backend.getUsers.mockImplementation(async (ids) => users.filter(({id}) => ids.includes(id)))
    return backend
  }

  const row = (id: string) => page.getByRole('button', {name: `Order ${id}`, exact: true})
  const heading = () => page.getByRole('heading', {name: /^Order #/})
  const listHeading = () => page.getByRole('heading', {name: 'Order List'})
  const button = (name: string) => page.getByRole('button', {name, exact: true})
  const choose = async (field: string, option: string) => {
    await page.getByRole('combobox', {name: field}).click()
    await page.getByRole('option', {name: option, exact: true}).click()
  }

  it('shows the order list at the root', async () => {
    await mountApp('/')

    await expect.element(row('1001')).toMatchTextContent(/Ada Lovelace/)
    await expect.element(row('1002')).toMatchTextContent(/Alan Turing/)
    expect(document.title).toBe('Order List — Native Example BP')
  })

  it('replaces an unknown url with the list', async () => {
    const {navigation} = await mountApp('/unknown', {entriesBefore: 1})

    await expect.element(listHeading()).toBeVisible()
    expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/', index: 1})
  })

  it('opens the clicked order, hiding the list', async () => {
    const {navigation} = await mountApp('/')

    await row('1001').click()

    await expect.element(heading()).toHaveTextContent('Order #1001')
    await expect.element(listHeading()).not.toBeInTheDocument()
    expect(navigation.currentEntry.url).toBe('http://localhost/order/1001')
    await expect.poll(() => document.title).toBe('Order #1001 — Native Example BP')
  })

  it('shows an order opened directly', async () => {
    await mountApp('/order/1002')

    await expect.element(heading()).toHaveTextContent('Order #1002')
    await expect.element(page.getByRole('textbox', {name: 'User Name'})).toHaveValue('Alan Turing')
  })

  it('saves the order, goes back to the list and shows the saved statuses there', async () => {
    const {navigation} = await mountApp('/')
    await row('1001').click()
    await expect.element(heading()).toBeVisible()

    await choose('Payment Status', 'Paid')
    await choose('Fulfillment Status', 'Fulfilled')
    await button('Save').click()

    await expect.element(listHeading()).toBeVisible()
    await expect.element(row('1001')).toMatchTextContent(/paid\s+fulfilled/)
    expect(navigation.currentEntry.index).toBe(0)
  })

  it('pops up a failure to save, keeping the order open', async () => {
    const {backend} = await mountApp('/order/1001')
    vi.spyOn(backend, 'saveOrder').mockRejectedValue(new ApiError('The server is down'))
    await expect.element(heading()).toBeVisible()

    await choose('Payment Status', 'Paid')
    await button('Save').click()

    await expect.element(page.getByText('The server is down')).toBeVisible()
    await expect.element(heading()).toBeVisible()
    await expect.element(button('Save')).toBeEnabled()
  })

  it('asks before leaving changes with Back, and goes back once confirmed', async () => {
    await mountApp('/')
    await row('1001').click()
    await choose('Payment Status', 'Paid')

    await button('← Back').click()
    await expect.element(page.getByText('Changes will be lost. Are you sure you want to close this order?')).toBeVisible()
    await button('Confirm').click()

    await expect.element(listHeading()).toBeVisible()
    await expect.element(row('1001')).toMatchTextContent(/unpaid/)
  })

  it('asks before the browser leaves changes, staying when cancelled', async () => {
    const {navigation} = await mountApp('/')
    await row('1001').click()
    await choose('Payment Status', 'Paid')

    navigation.back()
    await button('Cancel').click()
    await expect.element(heading()).toBeVisible()
    expect(navigation.currentEntry.url).toBe('http://localhost/order/1001')

    navigation.back()
    await button('Confirm').click()
    await expect.element(listHeading()).toBeVisible()
    expect(navigation.currentEntry.index).toBe(0)
  })

  it('replaces an order opened directly with the list on Back, staying in the app', async () => {
    const {navigation} = await mountApp('/order/1001', {entriesBefore: 1})
    await expect.element(heading()).toBeVisible()

    await button('← Back').click()

    await expect.element(listHeading()).toBeVisible()
    expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/', index: 1})
  })

  it('removes an order, once confirmed', async () => {
    await mountApp('/')

    await row('1001').getByRole('button', {name: 'Delete order'}).click()
    await expect.element(page.getByText('Are you sure you want to remove this order?')).toBeVisible()
    await button('Confirm').click()

    await expect.element(row('1001')).not.toBeInTheDocument()
    await expect.element(row('1002')).toBeVisible()
  })
})
