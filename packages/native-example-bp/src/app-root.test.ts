import {afterEach, expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {html} from 'lit'
import {FakeNavigation} from '../test/fake-navigation.js'
import {makeFakeServices, makeOrderRecord} from '../test/fixtures.js'
import {Router} from './services/router.js'
import './app-root.js'

afterEach(() => {
  document.title = ''
})

it('returns to the original list with the saved status without fetching the list again', async () => {
  const {backend, api, notifier, orderEvents} = makeFakeServices()
  const order = makeOrderRecord({id: '1001', paymentStatus: 'unpaid'})
  backend.listOrders.mockResolvedValue({list: [order], total: 1})
  backend.getOrder.mockResolvedValue(order)
  const navigation = new FakeNavigation('/')
  const services = {api, notifier, orderEvents, router: new Router(navigation.asNavigation())}
  page.render(html`<app-root .services=${services}></app-root>`)

  const row = page.getByRole('button', {name: 'Order 1001', exact: true})
  await expect.element(row).toMatchTextContent(/\bunpaid\b/)
  const originalRow = row.element()
  await row.click()

  await expect.element(page.getByRole('heading', {name: 'Order #1001'})).toBeVisible()
  expect(navigation.currentEntry.url).toBe('http://localhost/order/1001')
  await page.getByRole('combobox', {name: 'Payment Status'}).click()
  await page.getByRole('option', {name: 'Paid', exact: true}).click()
  await page.getByRole('button', {name: 'Save'}).click()

  await expect.element(row).toMatchTextContent(/\bpaid\b/)
  expect(row.element()).toBe(originalRow)
  expect(backend.listOrders).toHaveBeenCalledOnce()
  expect(navigation.currentEntry.index).toBe(0)
})
