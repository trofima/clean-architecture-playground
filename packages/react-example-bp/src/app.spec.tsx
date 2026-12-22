import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {BackendError} from '@/orders/data-access/orders-api'
import {makeQueryClient} from '@/query-client'
import {backend} from '@/testing/backend'
import {renderApp} from '@/testing/render-app'

describe('app', () => {
  it('shows the order list for an unknown URL', async () => {
    const {router} = await renderApp('/unknown/route')

    await expect.element(page.getByRole('heading', {level: 1, name: 'Orders'})).toBeVisible()
    await expect.element(page.getByText('#1', {exact: true})).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
  })

  it('opens an order from the list, saves its changes, and shows them in the list without loading it again', async () => {
    const {router} = await renderApp()
    await page.getByText('#2', {exact: true}).click()

    const address = page.getByLabelText('Shipping Address')
    await expect.element(address).toHaveValue('200 Shipping St')
    await userEvent.clear(address)
    await userEvent.type(address, '   ')
    await expect.element(page.getByText('Shipping address is required')).toBeVisible()
    await expect.element(page.getByRole('button', {name: 'Save'})).toBeDisabled()

    await userEvent.clear(address)
    await userEvent.type(address, 'New Address')
    await page.getByRole('combobox', {name: 'Payment Status'}).click()
    await page.getByRole('option', {name: 'paid', exact: true}).click()
    await page.getByRole('button', {name: 'Save'}).click()

    await expect.poll(() => router.state.location.pathname).toBe('/')
    const savedRow = page.getByRole('row').filter({hasText: '#2'})
    await expect.element(savedRow).not.toMatchTextContent(/unpaid/)
    expect(backend.orders[1]).toMatchObject({id: '2', paymentStatus: 'paid', shippingAddress: 'New Address'})
  })

  it('retries a query twice, and only when the backend is unreachable', () => {
    const retry = makeQueryClient().getDefaultOptions().queries?.retry as (failureCount: number, error: Error) => boolean
    const unreachable = new BackendError('The backend is unreachable', {code: 'unreachable'})

    expect(retry(0, unreachable)).toBe(true)
    expect(retry(1, unreachable)).toBe(true)
    expect(retry(2, unreachable)).toBe(false)
    expect(retry(0, new BackendError('Order "9" is not found', {code: 'not-found'}))).toBe(false)
  })
})
