import {act, screen, waitFor} from '@testing-library/react'
import type {UserEvent} from '@testing-library/user-event'
import {HttpResponse} from 'msw'
import {describe, expect, it} from 'vitest'
import {answerOnce, backend, failOnce, holdResponse, recordRequests} from '@/testing/backend'
import {makeOrder, makeOrderDto, makeUser} from '@/testing/fixtures'
import {renderApp} from '@/testing/render-app'
import {orderKeys} from '../data-access/queries'

const address = () => screen.getByLabelText('Shipping Address')
const save = () => screen.getByRole('button', {name: 'Save'})
const back = () => screen.getByRole('button', {name: 'Back'})
const changeAddress = async (user: UserEvent, value: string) => {
  const field = await screen.findByLabelText('Shipping Address')
  await user.clear(field)
  await user.type(field, value)
}

const choose = async (user: UserEvent, label: string, option: string) => {
  await user.click(await screen.findByRole('combobox', {name: label}))
  await user.click(await screen.findByRole('option', {name: option}))
}

describe('OrderDetailPage', () => {
  it('disables actions while loading, then displays the order with read-only fields', async () => {
    backend.seed({
      orders: [makeOrderDto({id: '7', user: '4', createdDate: '2023-11-12T08:12:01.010Z', sum: 1.125})],
      users: [makeUser({id: '4', name: 'Ada Lovelace', billingAddress: 'Billing Pl 4'})],
    })
    const release = holdResponse('get', '/orders/:id')
    renderApp('/orders/7')
    expect(await screen.findByRole('status')).toHaveTextContent('Loading order...')
    expect(back()).toBeDisabled()
    expect(save()).toBeDisabled()
    release()

    expect(await screen.findByLabelText('User Name')).toHaveValue('Ada Lovelace')
    expect(screen.getByLabelText('Created Date')).toHaveValue('2023-11-12, 08:12')
    expect(screen.getByLabelText('Sum')).toHaveValue('$1.13')
    expect(screen.getByLabelText('Billing Address')).toHaveValue('Billing Pl 4')
    for (const label of ['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])
      expect(screen.getByLabelText(label)).toBeDisabled()
    expect(address()).toBeEnabled()
    expect(save()).toBeDisabled()
  })

  it('reports a missing order and replaces a direct link with the list on Back', async () => {
    const {user, router} = renderApp('/orders/999')
    expect(await screen.findByRole('alert')).toHaveTextContent('Order "999" is not found (not-found)')
    expect(save()).toBeDisabled()
    await user.click(back())
    await screen.findByRole('heading', {name: 'Orders'})
    expect(router.history.length).toBe(1)
  })

  it('loads stale data again before allowing edits and switches orders when the URL changes', async () => {
    const {router, queryClient} = renderApp()
    await screen.findByText('#5')
    queryClient.setQueryData(orderKeys.detail('5'), makeOrder({id: '5', shippingAddress: 'Cached St'}), {updatedAt: Date.now() - 61_000})
    const release = holdResponse('get', '/orders/:id')
    await act(() => router.navigate({to: '/orders/$id', params: {id: '5'}}))
    expect(await screen.findByRole('status')).toHaveTextContent('Loading order...')
    expect(screen.queryByLabelText('Shipping Address')).toBeNull()
    release()
    expect(await screen.findByLabelText('Shipping Address')).toHaveValue('200 Shipping St')

    backend.orders[5] = {...backend.orders[5]!, shippingAddress: 'Addr 6'}
    await act(() => router.navigate({to: '/orders/$id', params: {id: '6'}}))
    expect(await screen.findByDisplayValue('Addr 6')).toBe(address())
  })

  it('enables Save only for valid changes and disables it after reverting them', async () => {
    const {user} = renderApp('/orders/5')
    await choose(user, 'Payment Status', 'paid')
    await waitFor(() => expect(save()).toBeEnabled())
    await choose(user, 'Payment Status', 'unpaid')
    await waitFor(() => expect(save()).toBeDisabled())

    await changeAddress(user, '   ')
    expect(await screen.findByText('Shipping address is required')).toBeInTheDocument()
    expect(save()).toBeDisabled()
    await changeAddress(user, '400 Updated Blvd')
    expect(screen.queryByText('Shipping address is required')).toBeNull()
    expect(save()).toBeEnabled()
  })

  it('disables editing during save, then reopens the server result from cache', async () => {
    const {router, user} = renderApp('/orders/5')
    await choose(user, 'Fulfillment Status', 'fulfilled')
    await changeAddress(user, 'New Address')
    const release = holdResponse('put', '/orders/:id')
    await user.click(save())
    expect(await screen.findByRole('button', {name: 'Saving...'})).toBeDisabled()
    expect(address()).toBeDisabled()
    expect(back()).toBeDisabled()
    release()

    await screen.findByText('#5')
    expect(backend.orders[4]).toMatchObject({fulfillmentStatus: 'fulfilled', shippingAddress: 'New Address'})
    const requests = recordRequests()
    await act(() => router.navigate({to: '/orders/$id', params: {id: '5'}}))
    expect(await screen.findByLabelText('Shipping Address')).toHaveValue('New Address')
    expect(screen.getByLabelText('Updated Date')).toHaveValue(backend.orders[4]!.updatedDate.slice(0, 16).replace('T', ', '))
    expect(requests).toEqual([])
  })

  it('submits the form on Enter in the address field', async () => {
    const {user} = renderApp('/orders/5')
    await changeAddress(user, 'Enter St{Enter}')
    await screen.findByRole('heading', {name: 'Orders'})
    expect(backend.orders[4]?.shippingAddress).toBe('Enter St')
  })

  it.each([
    {message: 'Conflict', fail: () => failOnce('put', '/orders/:id', 409, {message: 'Conflict'})},
    {
      message: 'Invalid order record: has invalid fields: updatedDate',
      fail: () => answerOnce('put', '/orders/:id', () => HttpResponse.json({...backend.orders[4], updatedDate: 'yesterday'})),
    },
  ])('keeps unsaved changes for retry after $message', async ({fail, message}) => {
    const {user} = renderApp('/orders/5')
    fail()
    await changeAddress(user, 'Retry Address')
    await user.click(save())
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(address()).toHaveValue('Retry Address')
    expect(save()).toBeEnabled()
  })

  it('keeps the next order open when a previous save finishes late', async () => {
    const {router, user, queryClient} = renderApp()
    await user.click(await screen.findByText('#5'))
    await changeAddress(user, 'Left St')
    const release = holdResponse('put', '/orders/:id')
    await user.click(save())
    await screen.findByRole('button', {name: 'Saving...'})
    act(() => { void router.navigate({to: '/'}) })
    await user.click(await screen.findByRole('button', {name: 'Confirm'}))
    await user.click(await screen.findByText('#6'))
    await screen.findByRole('heading', {name: 'Order #6'})
    release()
    await waitFor(() => expect(queryClient.isMutating()).toBe(0))
    expect(backend.orders[4]?.shippingAddress).toBe('Left St')
    expect(router.state.location.pathname).toBe('/orders/6')
  })

  it('preserves edits when navigation is cancelled and discards them when Back is confirmed', async () => {
    const {user, router} = renderApp('/orders/5')
    await changeAddress(user, 'Unsaved Change')
    act(() => { void router.navigate({to: '/'}) })
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Changes will be lost')
    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    expect(address()).toHaveValue('Unsaved Change')
    await user.click(back())
    await user.click(await screen.findByRole('button', {name: 'Confirm'}))
    await screen.findByRole('heading', {name: 'Orders'})
    expect(router.history.length).toBe(1)
    expect(backend.orders[4]?.shippingAddress).toBe('200 Shipping St')
  })
})
