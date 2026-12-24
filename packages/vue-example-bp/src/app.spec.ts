import {afterEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {renderApp} from '@/testing/render-app'
import {makeOrder, makeOrderSummary} from '@/testing/fixtures'
import {makeAppRouter} from '@/router'

describe('Vue Example BP app flows & routing', () => {
  afterEach(() => vi.restoreAllMocks())

  it('redirects unknown paths to /, defines scrollBehavior, and supports default history', async () => {
    const {router} = await renderApp(
      {listOrders: vi.fn().mockResolvedValue({total: 1, list: [makeOrderSummary({id: '1', userName: 'Alice'})]})},
      '/unknown/route',
    )

    await expect.element(page.getByRole('heading', {level: 1, name: 'Orders'})).toBeVisible()
    await expect.element(page.getByText('Alice')).toBeVisible()
    expect(router.currentRoute.value.fullPath).toBe('/')

    const scroll = router.options.scrollBehavior!
    expect(scroll(router.currentRoute.value, router.currentRoute.value, {left: 0, top: 150})).toEqual({left: 0, top: 150})
    expect(scroll(router.currentRoute.value, router.currentRoute.value, null)).toEqual({top: 0})

    const defaultRouter = makeAppRouter()
    expect(defaultRouter).toBeDefined()
  })

  it('lists orders, opens detail, validates shipping address live, saves, and updates list cache without reloading', async () => {
    const sampleOrder = makeOrder({id: '1', shippingAddress: 'Old Address'})
    const sampleSummary = makeOrderSummary({id: '1', userName: 'Alice', paymentStatus: 'unpaid'})
    const {api, router} = await renderApp({
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn().mockImplementation(async (order) => order),
    })

    await expect.element(page.getByText('Alice')).toBeVisible()
    await page.getByText('Alice').click()

    const address = page.getByLabelText('Shipping Address')
    await expect.element(address).toHaveValue('Old Address')

    await userEvent.clear(address)
    await userEvent.type(address, '   ')
    await expect.element(page.getByText('Shipping address is required')).toBeVisible()
    await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

    await userEvent.clear(address)
    await userEvent.type(address, 'New Address')
    await page.getByRole('combobox', {name: 'Payment Status'}).click()
    await page.getByRole('option', {name: 'paid', exact: true}).click()
    await expect.element(page.getByRole('button', {name: 'Save'})).toBeEnabled()

    await page.getByRole('button', {name: 'Save'}).click()
    await expect.poll(() => router.currentRoute.value.fullPath).toBe('/')
    await expect.element(page.getByText('paid')).toBeVisible()
    expect(api.saveOrder).toHaveBeenCalledTimes(1)
    expect(api.listOrders).toHaveBeenCalledTimes(1)
  })
})
