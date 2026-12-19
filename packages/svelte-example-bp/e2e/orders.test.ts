import {type Page, expect, test} from '@playwright/test'
import {restoreBackendData} from './backend.ts'

// Short enough that the first page of orders reaches past the infinite scroll's look-ahead (200px below the
// viewport): more orders load only as the end of the list is scrolled into view
test.use({viewport: {width: 1280, height: 300}})
test.beforeEach(() => restoreBackendData())

const orderRows = (page: Page) => page.getByRole('region', {name: 'Order list'}).getByRole('rowgroup').nth(1).getByRole('row')
const paging = (page: Page) => page.getByTestId('paging')
const dialog = (page: Page) => page.getByRole('alertdialog')
const field = (page: Page, name: string) => page.getByLabel(name, {exact: true})
const backButton = (page: Page) => page.getByRole('button', {name: 'Back'})
const historyIndex = (page: Page) => page.evaluate(() => window.navigation.currentEntry?.index)
const scrollToEnd = (page: Page) => orderRows(page).last().scrollIntoViewIfNeeded()
// The code of the app's pages, as Vite's dev server serves it
const failLoadingPage = (page: Page, code: RegExp) => page.route(code, (route) => route.abort())
const orderPageCode = /\/src\/routes\/orders\//
const orderListPageCode = /\/src\/routes\/\+page\.svelte/

const openOrderList = async (page: Page) => {
  await page.goto('/')
  await expect(paging(page)).toHaveText('Page 1/21 · 5 of 103 orders')
}

test('lists the orders page by page, as the end of the list comes into view', async ({page}) => {
  await openOrderList(page)
  await expect(page).toHaveTitle('Order List — Svelte Example BP')
  await expect(orderRows(page).first()).toContainText('Punjk Srenjk')

  await scrollToEnd(page)
  await expect(page.getByRole('status').getByText('Loading more orders...')).toBeVisible()

  await expect(paging(page)).toHaveText('Page 2/21 · 10 of 103 orders')
  await expect(orderRows(page)).toHaveCount(10)
})

test('leads unknown URLs to the order list', async ({page}) => {
  await page.goto('/no/such/page')
  await expect(page).toHaveURL('/')
  await expect(paging(page)).toHaveText('Page 1/21 · 5 of 103 orders')
})

test('edits an order, showing its saved statuses in the list as it was left', async ({page}) => {
  await openOrderList(page)
  await scrollToEnd(page)
  await expect(orderRows(page)).toHaveCount(10)
  await expect(orderRows(page).first()).toContainText('unpaid')

  await orderRows(page).first().click()
  await expect(page).toHaveURL('/orders/1')
  await expect(page).toHaveTitle('Order #1 — Svelte Example BP')
  await expect(page.getByRole('heading', {name: 'Order #1'})).toBeVisible()
  await field(page, 'Payment Status').selectOption('paid')
  await field(page, 'Shipping Address').fill('Ukraine, Kyiv, Khreshchatyk St, 1')
  const reloads: string[] = []
  page.on('request', (request) => request.url().includes('/api/orders?offset=0') && reloads.push(request.url()))
  await field(page, 'Shipping Address').press('Enter')
  await expect(page.getByRole('button', {name: 'Saving...'})).toBeDisabled()

  // Back where it was left: the list is not loaded again, and may go on loading more from there
  await expect(page).toHaveURL('/')
  await expect(orderRows(page).first().getByText('paid', {exact: true})).toBeVisible()
  expect(await orderRows(page).count()).toBeGreaterThanOrEqual(10)
  expect(reloads).toEqual([])

  await orderRows(page).first().click()
  await expect(field(page, 'Shipping Address')).toHaveValue('Ukraine, Kyiv, Khreshchatyk St, 1')
  await expect(field(page, 'Payment Status')).toHaveValue('paid')
})

test('requires a shipping address', async ({page}) => {
  await page.goto('/orders/2')

  await field(page, 'Shipping Address').fill(' ')

  await expect(page.getByText('Shipping address is required')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Save'})).toBeDisabled()
})

test.describe('leaving an order with changes', () => {
  const openChangedOrder = async (page: Page) => {
    await openOrderList(page)
    await orderRows(page).nth(2).click()
    await field(page, 'Shipping Address').fill('Somewhere else')
  }

  test('asks before discarding them, by Back', async ({page}) => {
    await openChangedOrder(page)

    await backButton(page).click()
    await expect(dialog(page)).toContainText('Changes will be lost. Are you sure you want to close this order?')
    await dialog(page).getByRole('button', {name: 'Cancel'}).click()
    await expect(page).toHaveURL('/orders/3')
    await expect(field(page, 'Shipping Address')).toHaveValue('Somewhere else')

    await backButton(page).click()
    await dialog(page).getByRole('button', {name: 'Confirm'}).click()
    await expect(page).toHaveURL('/')
    expect(await historyIndex(page)).toBe(0)
    await expect(orderRows(page).nth(2)).toContainText('Chvjak Pjak')
  })

  test('asks before discarding them, by the browser\'s back', async ({page}) => {
    await openChangedOrder(page)

    await page.evaluate(() => history.back())
    await expect(dialog(page)).toBeVisible()
    await expect(page).toHaveURL('/orders/3')
    await dialog(page).getByRole('button', {name: 'Cancel'}).click()
    await expect.poll(() => historyIndex(page)).toBe(1)
    await expect(field(page, 'Shipping Address')).toHaveValue('Somewhere else')

    await page.evaluate(() => history.back())
    await dialog(page).getByRole('button', {name: 'Confirm'}).click()
    await expect(page).toHaveURL('/')
    expect(await historyIndex(page)).toBe(0)
  })

  test('asks once for navigations made while asking', async ({page}) => {
    await openChangedOrder(page)

    await page.evaluate(() => history.back())
    await expect(dialog(page)).toBeVisible()
    await page.evaluate(() => history.back())
    await dialog(page).getByRole('button', {name: 'Confirm'}).click()

    await expect(page).toHaveURL('/')
    await expect(dialog(page)).toBeHidden()
    expect(await historyIndex(page)).toBe(0)
  })

  test('lets the app be left without asking', async ({page}) => {
    await openChangedOrder(page)
    const dialogs: string[] = []
    page.on('dialog', (browserDialog) => {
      dialogs.push(browserDialog.type())
      void browserDialog.dismiss()
    })

    await page.reload()

    await expect(field(page, 'Shipping Address')).not.toHaveValue('Somewhere else')
    expect(dialogs).toEqual([])
  })
})

test('goes back to where the order was opened from, after a reload', async ({page}) => {
  await openOrderList(page)
  await orderRows(page).first().click()
  await expect(page).toHaveURL('/orders/1')

  await page.reload()
  await expect(field(page, 'Shipping Address')).toBeVisible()
  await backButton(page).click()

  await expect(page).toHaveURL('/')
  expect(await historyIndex(page)).toBe(0)
})

test('replaces an order opened directly with the list, without leaving the app', async ({page}) => {
  await openOrderList(page)
  await page.goto('/orders/1')
  await expect(field(page, 'Shipping Address')).toBeVisible()

  await backButton(page).click()

  await expect(page).toHaveURL('/')
  expect(await historyIndex(page)).toBe(1)
})

test('removes an order once confirmed', async ({page}) => {
  await openOrderList(page)

  await orderRows(page).first().getByRole('button', {name: 'Delete order'}).click()
  await dialog(page).getByRole('button', {name: 'Confirm'}).click()
  await expect(orderRows(page).first().getByRole('status', {name: 'Updating order'})).toBeVisible()

  await expect(orderRows(page).first()).toContainText('Chmykh Zhvykh')
  // The end of the list may come into view, loading more
  await expect(paging(page)).toContainText(' of 102 orders')
})

test('shows why an order failed to load, and goes back to the list from it', async ({page}) => {
  await page.goto('/orders/999')

  await expect(page.getByRole('alert')).toHaveText('Order loading failed with error: Order "999" is not found (not-found)')

  await backButton(page).click()
  await expect(page).toHaveURL('/')
  await expect(orderRows(page)).toHaveCount(5)
})

test('notifies why an order could not be opened, staying on the list', async ({page}) => {
  await openOrderList(page)
  await failLoadingPage(page, orderPageCode)

  await orderRows(page).first().click()

  await expect(page.getByRole('alert')).toContainText('Failed to fetch dynamically imported module')
  await expect(page).toHaveURL('/')
  await expect(orderRows(page)).toHaveCount(5)
})

test('notifies why an order could not be closed, staying on it', async ({page}) => {
  await page.goto('/orders/1')
  await expect(field(page, 'Shipping Address')).toBeVisible()
  await failLoadingPage(page, orderListPageCode)

  await backButton(page).click()

  await expect(page.getByRole('alert')).toContainText('Failed to fetch dynamically imported module')
  await expect(page).toHaveURL('/orders/1')
})
