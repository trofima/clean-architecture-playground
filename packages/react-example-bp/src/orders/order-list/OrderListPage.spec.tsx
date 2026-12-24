import {act, fireEvent, screen, waitFor, within} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {backend, failOnce, holdResponse, recordRequests} from '@/testing/backend'
import {makeOrderDto, makeOrderDtos, makeUser} from '@/testing/fixtures'
import {renderApp} from '@/testing/render-app'

const row = async (id: string) => (await screen.findByText(`#${id}`)).closest('tr')!
const deleteButton = async (id: string) => within(await row(id)).getByRole('button', {name: 'Delete order'})
const refresh = () => screen.getByRole('button', {name: 'Refresh'})
const confirm = () => screen.findByRole('button', {name: 'Confirm'})

// jsdom has no layout. Give the list a scrollable height and let the real hook handle scroll events.
const scrollList = () => {
  const height = 2 * window.innerHeight
  vi.spyOn(screen.getByRole('main'), 'offsetHeight', 'get').mockReturnValue(height)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(height)
  return (y = window.innerHeight) => {
    vi.stubGlobal('scrollY', y)
    fireEvent.scroll(window)
  }
}

describe('OrderListPage', () => {
  it('disables refresh until the first page loads and shows the order and user data', async () => {
    backend.seed({
      orders: [
        makeOrderDto({id: '1', user: '1', createdDate: '2023-11-12T08:12:01.010Z', sum: 1234.5}),
        makeOrderDto({id: '2', user: 'gone', sum: 1.125, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
        ...makeOrderDtos(10, 3),
      ],
      users: [makeUser({id: '1', name: 'Evan Gutmann'})],
    })
    const release = holdResponse('get', '/orders')
    renderApp()
    expect(await screen.findByRole('button', {name: 'Refreshing...'})).toBeDisabled()
    release()

    const first = await row('1')
    expect(first).toHaveTextContent('Evan Gutmann')
    expect(first).toHaveTextContent('2023-11-12, 08:12')
    expect(first).toHaveTextContent('$1,234.50')
    expect(first).toHaveTextContent(/unpaid.*pending/)
    const second = await row('2')
    expect(second).toHaveTextContent('?')
    expect(second).toHaveTextContent('$1.13')
    expect(second).toHaveTextContent(/paid.*fulfilled/)
    expect(refresh()).toBeEnabled()
    expect(screen.getByRole('region', {name: 'Order list'})).toHaveTextContent('10 of 12')
  })

  it('clears the initial load error during retry and shows an empty page when there are no orders', async () => {
    backend.seed({orders: []})
    failOnce('get', '/orders', 503, {message: 'Server down', code: 'unavailable'})
    const {user} = renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down (unavailable)')
    const release = holdResponse('get', '/orders')
    await user.click(refresh())
    expect(await screen.findByRole('button', {name: 'Refreshing...'})).toBeDisabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    release()
    await waitFor(() => expect(refresh()).toBeEnabled())
    expect(screen.getByRole('region', {name: 'Order list'})).toHaveTextContent('0 of 0')
  })

  it('keeps the previous data on a failed refresh and displays the next successful refresh', async () => {
    const {user} = renderApp()
    expect(await row('1')).toHaveTextContent('$10.00')
    failOnce('get', '/orders', 500, {message: 'Refresh failed'})
    await user.click(refresh())
    expect(await screen.findByText('Refresh failed')).toBeInTheDocument()
    expect(await row('1')).toHaveTextContent('$10.00')

    backend.orders[0] = {...backend.orders[0]!, sum: 99}
    await user.click(refresh())
    expect(await screen.findByText('$99.00')).toBeInTheDocument()
  })

  it('keeps the first page after a failure and retries only after scrolling away and back', async () => {
    renderApp()
    await row('10')
    const scroll = scrollList()
    const requests = recordRequests()
    failOnce('get', '/orders', 500, {message: 'Next page failed'})
    scroll()
    expect(await screen.findByText('Next page failed')).toBeInTheDocument()
    expect(await row('1')).toBeInTheDocument()
    scroll()
    expect(requests).toHaveLength(1)

    const release = holdResponse('get', '/orders')
    scroll(0)
    scroll()
    expect(await screen.findByText('Loading more...')).toBeInTheDocument()
    expect(refresh()).toBeDisabled()
    release()
    await row('12')
    expect(screen.getByRole('region', {name: 'Order list'})).toHaveTextContent('12 of 12')
    expect(requests.filter((request) => request.startsWith('GET /api/orders'))).toHaveLength(2)
  })

  it.each(['{Enter}', ' '])('opens the focused row on %j', async (key) => {
    const {user, router} = renderApp()
    const order = await row('3')
    order.focus()
    await user.keyboard(key)
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders/3'))
  })

  it('pressing Enter on Delete asks for confirmation without opening the order', async () => {
    const {user, router} = renderApp()
    const button = await deleteButton('1')
    button.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Are you sure you want to remove this order?')
    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    expect(router.state.location.pathname).toBe('/')
    expect(backend.orders).toHaveLength(12)
  })

  it('blocks opening or deleting an order again while removal is pending', async () => {
    const {user, router} = renderApp()
    const release = holdResponse('delete', '/orders/:id')
    await user.click(await deleteButton('1'))
    await user.click(await confirm())
    const order = await row('1')
    expect(await within(order).findByRole('progressbar', {name: 'Removing order'})).toBeInTheDocument()
    expect(within(order).queryByRole('button', {name: 'Delete order'})).toBeNull()
    await user.click(order)
    expect(router.state.location.pathname).toBe('/')
    release()
    await waitFor(() => expect(order).not.toBeInTheDocument())
    expect(screen.getByRole('region', {name: 'Order list'})).toHaveTextContent('9 of 11')
  })

  it('reports a failed removal and enables Delete again', async () => {
    const {user} = renderApp()
    failOnce('delete', '/orders/:id', 500, {message: 'Removal failed'})
    await user.click(await deleteButton('1'))
    await user.click(await confirm())
    expect(await screen.findByText('Removal failed')).toBeInTheDocument()
    expect(await deleteButton('1')).toBeEnabled()
  })

  it('applies a pending removal to the refreshed list', async () => {
    const {user} = renderApp()
    const release = holdResponse('delete', '/orders/:id')
    await user.click(await deleteButton('1'))
    await user.click(await confirm())
    await screen.findByRole('progressbar', {name: 'Removing order'})
    await user.click(refresh())
    await waitFor(() => expect(screen.getByText('#1').closest('tr')).not.toHaveAttribute('aria-busy'))
    release()
    await waitFor(() => expect(screen.queryByText('#1')).toBeNull())
  })

  it('skips removal if the order disappeared while awaiting confirmation', async () => {
    const {user, queryClient} = renderApp()
    await user.click(await deleteButton('1'))
    const button = await confirm()
    const requests = recordRequests()
    backend.orders = backend.orders.filter(({id}) => id !== '1')
    await act(() => queryClient.refetchQueries({queryKey: ['orders', 'list']}))
    await user.click(button)
    expect(requests.filter((request) => request.startsWith('DELETE'))).toEqual([])
  })
})
