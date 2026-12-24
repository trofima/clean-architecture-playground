import {screen, within} from '@testing-library/react'
import {expect, it} from 'vitest'
import {recordRequests} from '@/testing/backend'
import {renderApp} from '@/testing/render-app'

it('returns to the list with the saved status without fetching the list again', async () => {
  const {user} = renderApp()
  const order = await screen.findByText('#2')
  expect(order.closest('tr')).toHaveTextContent('unpaid')
  const requests = recordRequests()

  await user.click(order)
  await user.click(await screen.findByRole('combobox', {name: 'Payment Status'}))
  await user.click(await screen.findByRole('option', {name: 'paid'}))
  await user.click(screen.getByRole('button', {name: 'Save'}))

  await screen.findByRole('heading', {name: 'Orders'})
  const saved = await screen.findByText('#2')
  expect(within(saved.closest('tr')!).getByText('paid')).toBeInTheDocument()
  expect(requests).toEqual(['GET /api/orders/2', 'PUT /api/orders/2'])
})
