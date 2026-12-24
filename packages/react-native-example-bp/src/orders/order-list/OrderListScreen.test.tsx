import {act, fireEvent, screen, waitFor} from '@testing-library/react-native'
import {sampleSummary, setupOrders} from '@/testing/orders'
import {router} from 'expo-router'
import {OrderListScreen} from './OrderListScreen'

it('opens the selected order', async () => {
  const {renderScreen} = setupOrders()
  await renderScreen(<OrderListScreen />)
  await fireEvent.press(await screen.findByText('Alice'))
  expect(router.push).toHaveBeenCalledWith({pathname: '/orders/[id]', params: {id: '1'}})
})

it('retries a failed first load and shows an empty page', async () => {
  const {api, renderScreen} = setupOrders()
  api.listOrders.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({total: 0, list: []})
  await renderScreen(<OrderListScreen />)
  expect(await screen.findByText('Offline')).toBeOnTheScreen()
  await fireEvent.press(screen.getByLabelText('Refresh'))
  expect(await screen.findByText('No orders found.')).toBeOnTheScreen()
  expect(screen.queryByText('Offline')).toBeNull()
})

it('appends the next page at the loaded offset and stops at the total', async () => {
  const {api, renderScreen} = setupOrders()
  api.listOrders.mockResolvedValueOnce({total: 2, list: [sampleSummary]})
    .mockResolvedValueOnce({total: 2, list: [{...sampleSummary, id: '2', userName: 'Bob'}]})
  await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  await fireEvent(screen.getByTestId('orders-list'), 'endReached')
  expect(await screen.findByText('Bob')).toBeOnTheScreen()
  expect(api.listOrders).toHaveBeenLastCalledWith({offset: 1, limit: 10}, expect.anything())
  await fireEvent(screen.getByTestId('orders-list'), 'endReached')
  expect(api.listOrders).toHaveBeenCalledTimes(2)
})

it('keeps the existing orders visible when a refresh fails', async () => {
  const {api, renderScreen} = setupOrders()
  await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  api.listOrders.mockRejectedValueOnce(new Error('Offline'))
  await fireEvent.press(screen.getByLabelText('Refresh'))
  expect(await screen.findByText('Offline')).toBeOnTheScreen()
  expect(screen.getByText('Alice')).toBeOnTheScreen()
  await fireEvent.press(screen.getByText('Dismiss'))
  await waitFor(() => expect(screen.queryByText('Offline')).toBeNull())
})

it('only removes a confirmed order and never opens it when pressing Delete', async () => {
  const {api, renderScreen} = setupOrders()
  await renderScreen(<OrderListScreen />)
  await fireEvent.press(await screen.findByLabelText('Delete order'))
  await fireEvent.press(await screen.findByText('Cancel'))
  expect(api.removeOrder).not.toHaveBeenCalled()
  let finish!: () => void
  api.removeOrder.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  await fireEvent.press(screen.getByLabelText('Delete order'))
  await fireEvent.press(await screen.findByText('Remove'))
  expect(await screen.findByLabelText('Removing order')).toBeOnTheScreen()
  await fireEvent.press(screen.getByText('Alice'))
  await act(async () => finish())
  expect(await screen.findByText('No orders found.')).toBeOnTheScreen()
  expect(api.removeOrder).toHaveBeenCalledWith('1')
  expect(api.listOrders).toHaveBeenCalledTimes(1)
  expect(router.push).not.toHaveBeenCalled()
})

it('allows retrying a failed removal', async () => {
  const {api, renderScreen} = setupOrders()
  api.removeOrder.mockRejectedValueOnce(new Error('Remove failed'))
  await renderScreen(<OrderListScreen />)
  await fireEvent.press(await screen.findByLabelText('Delete order'))
  await fireEvent.press(await screen.findByText('Remove'))
  expect(await screen.findByText('Remove failed')).toBeOnTheScreen()
  await fireEvent.press(screen.getByLabelText('Delete order'))
  await fireEvent.press(await screen.findByText('Remove'))
  expect(await screen.findByText('No orders found.')).toBeOnTheScreen()
})

it('prevents a second refresh from the app bar while a pull is pending', async () => {
  const {api, renderScreen} = setupOrders()
  await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  let finish!: () => void
  api.listOrders.mockReturnValueOnce(new Promise(resolve => {
    finish = () => resolve({total: 0, list: []})
  }))
  await fireEvent(screen.getByTestId('orders-list'), 'refresh')
  const refresh = () => screen.getByLabelText('Refresh')
  await waitFor(() => expect(refresh()).toBeDisabled())
  await act(async () => finish())
  expect(await screen.findByText('No orders found.')).toBeOnTheScreen()
  expect(refresh()).toBeEnabled()
})

it('keeps the first page visible and reports a failure loading the next page', async () => {
  const {api, renderScreen} = setupOrders()
  api.listOrders.mockResolvedValueOnce({total: 2, list: [sampleSummary]})
    .mockRejectedValueOnce(new Error('Next page unavailable'))
  await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  await fireEvent(screen.getByTestId('orders-list'), 'endReached')

  expect(await screen.findByText('Next page unavailable')).toBeOnTheScreen()
  expect(screen.getByText('Alice')).toBeOnTheScreen()
  expect(screen.queryByText('Loading more...')).toBeNull()
})

it('cancels pagination on pull to refresh and ignores a late page', async () => {
  const {api, renderScreen} = setupOrders()
  let finishPage!: () => void
  api.listOrders.mockResolvedValueOnce({total: 2, list: [sampleSummary]})
    .mockReturnValueOnce(new Promise(resolve => {
      finishPage = () => resolve({total: 2, list: [{...sampleSummary, id: '2', userName: 'Bob'}]})
    }))
    .mockResolvedValueOnce({total: 1, list: [{...sampleSummary, userName: 'Carol'}]})
  await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  await fireEvent(screen.getByTestId('orders-list'), 'endReached')
  await screen.findByText('Loading more...')
  const pageSignal = api.listOrders.mock.calls[1]?.[1]

  await fireEvent(screen.getByTestId('orders-list'), 'refresh')
  await screen.findByText('Carol')
  expect(pageSignal?.aborted).toBe(true)
  await act(async () => finishPage())
  expect(screen.getByText('Carol')).toBeOnTheScreen()
  expect(screen.queryByText('Bob')).toBeNull()
  expect(screen.queryByText('Alice')).toBeNull()
})
