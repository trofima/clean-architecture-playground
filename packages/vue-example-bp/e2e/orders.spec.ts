import {type Page, expect, test} from '@playwright/test'
import {restoreBackendData} from './backend'

test.beforeEach(() => restoreBackendData())

const orderRows = (page: Page) => page.getByRole('row').filter({has: page.getByRole('cell')})
const footer = (page: Page) => page.getByRole('region', {name: 'Order list'}).locator('footer')

test('lists the orders page by page', async ({page}) => {
  await page.goto('/')

  await expect(orderRows(page)).toHaveCount(10)
  await expect(footer(page)).toContainText('Page 1/11')
  await expect(footer(page)).toContainText('10 of 103')

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(footer(page)).toContainText('Loading more...')

  await expect(orderRows(page)).toHaveCount(20)
  await expect(footer(page)).toContainText('Page 2/11')
})

test('edits an order and shows its new status in the list', async ({page}) => {
  await page.goto('/')
  const firstOrder = orderRows(page).first()
  await expect(firstOrder).toContainText('Punjk Srenjk')
  await expect(firstOrder).toContainText('unpaid')

  await firstOrder.click()
  await expect(page).toHaveURL('/orders/1')
  await expect(page).toHaveTitle('Order #1 — Vue Example BP')
  await expect(page.getByRole('heading', {name: 'Order #1', level: 1})).toBeVisible()

  await page.getByRole('combobox', {name: 'Payment Status'}).click()
  await page.getByRole('option', {name: 'paid', exact: true}).click()
  await expect(page.getByRole('listbox')).toBeHidden()

  const address = page.getByRole('textbox', {name: 'Shipping Address'})
  await address.fill('Ukraine, Kyiv, Khreshchatyk St, 1')
  await address.press('Enter')
  await expect(page.getByRole('button', {name: 'Saving...'})).toBeDisabled()

  await expect(page).toHaveURL('/')
  await expect(orderRows(page).first()).not.toContainText('unpaid')

  await orderRows(page).first().click()
  await expect(page.getByRole('textbox', {name: 'Shipping Address'})).toHaveValue('Ukraine, Kyiv, Khreshchatyk St, 1')
})

test('requires a shipping address', async ({page}) => {
  await page.goto('/orders/2')
  const address = page.getByRole('textbox', {name: 'Shipping Address'})

  await address.fill(' ')

  await expect(address).toBeFocused()
  await expect(page.getByText('Shipping address is required')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Save'})).toBeDisabled()
})

test('asks before discarding changes, however the order is left', async ({page}) => {
  await page.goto('/')
  await orderRows(page).nth(2).click()
  await page.getByRole('textbox', {name: 'Shipping Address'}).fill('Somewhere else')

  await page.getByRole('button', {name: 'Back'}).click()
  const dialog = page.getByRole('alertdialog', {name: 'Changes will be lost. Are you sure you want to close this order?'})
  await expect(dialog).toContainText('Changes will be lost. Are you sure you want to close this order?')
  await dialog.getByRole('button', {name: 'Cancel'}).click()
  await expect(page).toHaveURL('/orders/3')

  await page.goBack()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', {name: 'Cancel'}).click()
  await expect(page).toHaveURL('/orders/3')

  await page.getByRole('button', {name: 'Back'}).click()
  await dialog.getByRole('button', {name: 'Confirm'}).click()
  await expect(page).toHaveURL('/')
  await expect(orderRows(page)).toHaveCount(10)
})

test('removes an order once confirmed', async ({page}) => {
  await page.goto('/')
  await expect(orderRows(page).first()).toContainText('Punjk Srenjk')

  await orderRows(page).first().getByRole('button', {name: 'Delete order'}).click()
  const dialog = page.getByRole('alertdialog', {name: 'Are you sure you want to remove this order?'})
  await dialog.getByRole('button', {name: 'Confirm'}).click()
  await expect(orderRows(page).first().getByRole('progressbar', {name: 'Removing order'})).toBeVisible()

  await expect(orderRows(page)).toHaveCount(9)
  await expect(orderRows(page).first()).toContainText('Chmykh Zhvykh')
  await expect(footer(page)).toContainText('9 of 102')
})

test('shows why an order failed to load, and goes back to the list from it', async ({page}) => {
  await page.goto('/orders/999')

  await expect(page.getByRole('alert')).toContainText('Order loading failed with error')
  await expect(page.getByRole('alert')).toContainText('Order "999" is not found (not-found)')

  await page.getByRole('button', {name: 'Back'}).click()
  await expect(page).toHaveURL('/')
  await expect(orderRows(page)).toHaveCount(10)
})

test('keeps the second page on return and refreshes the loaded range after a deletion', async ({page}) => {
  const requests: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname === '/api/orders') requests.push(url.search)
  })
  await page.goto('/')
  await expect(orderRows(page)).toHaveCount(10)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(orderRows(page)).toHaveCount(20)
  await orderRows(page).nth(11).press('Enter')
  await expect(page.getByRole('heading', {name: 'Order #12'})).toBeVisible()
  await page.getByRole('button', {name: 'Back'}).click()
  await expect(orderRows(page)).toHaveCount(20)
  await expect(page).toHaveTitle('Order List — Vue Example BP')
  expect(requests).toEqual(['?offset=0&limit=10', '?offset=10&limit=10'])

  await orderRows(page).nth(11).getByRole('button', {name: 'Delete order'}).press('Enter')
  await page.getByRole('button', {name: 'Confirm'}).click()
  await expect(orderRows(page)).toHaveCount(19)
  await page.getByRole('button', {name: 'Refresh'}).click()
  await expect(page.getByRole('button', {name: 'Refresh', exact: true})).toBeEnabled()
  await expect(footer(page)).toContainText('19 of 102')
  expect(requests.at(-1)).toBe('?offset=0&limit=19')
})
