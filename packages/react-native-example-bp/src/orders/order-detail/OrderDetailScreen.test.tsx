import {act, fireEvent, screen, waitFor} from '@testing-library/react-native'
import {sampleOrder, setupOrders} from '@/testing/orders'
import {router, usePreventRemove} from 'expo-router'
import {HttpApiError} from '../data-access/orders-api'
import {OrderListScreen} from '../order-list/OrderListScreen'
import {OrderDetailScreen} from './OrderDetailScreen'

const editAddress = async (value: string) => {
  await fireEvent.changeText(await screen.findByLabelText('Shipping Address'), value)
}

it('blocks saving an unchanged or blank address', async () => {
  const {renderScreen, api} = setupOrders()
  await renderScreen(<OrderDetailScreen id="1" />)
  expect(await screen.findByDisplayValue('Old Address')).toBeOnTheScreen()
  expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled()
  await editAddress('   ')
  expect(await screen.findByText('Shipping address is required')).toBeOnTheScreen()
  expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled()
  expect(api.saveOrder).not.toHaveBeenCalled()
})

it('saves edits and shows the returned statuses in the cached list without refetching', async () => {
  const {api, renderScreen} = setupOrders()
  const view = await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  await view.rerender(<OrderDetailScreen id="1" />)
  await editAddress('New Address')
  await fireEvent.press(screen.getByText('paid'))
  await fireEvent.press(screen.getByText('fulfilled'))
  await fireEvent.press(screen.getByRole('button', {name: 'Save'}))
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
  expect(api.saveOrder).toHaveBeenCalledWith({
    ...sampleOrder, shippingAddress: 'New Address', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled',
  })
  await view.rerender(<OrderListScreen />)
  expect(screen.getByText('paid')).toBeOnTheScreen()
  expect(screen.getByText('fulfilled')).toBeOnTheScreen()
  expect(api.listOrders).toHaveBeenCalledTimes(1)
})

it('disables Save and Back until the server confirms the edit', async () => {
  const {api, renderScreen} = setupOrders()
  let finish!: () => void
  api.saveOrder.mockImplementationOnce(order => new Promise(resolve => {
    finish = () => resolve(order)
  }))
  await renderScreen(<OrderDetailScreen id="1" />)
  await editAddress('Changed')
  await fireEvent.press(screen.getByRole('button', {name: 'Save'}))
  expect(await screen.findByRole('button', {name: 'Saving...'})).toBeDisabled()
  expect(screen.getByLabelText('Back')).toBeDisabled()
  expect(router.back).not.toHaveBeenCalled()
  await act(async () => finish())
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
})

it('keeps edits after a failed save so the user can retry', async () => {
  const {api, renderScreen} = setupOrders()
  api.saveOrder.mockRejectedValueOnce(new Error('Save failed'))
  await renderScreen(<OrderDetailScreen id="1" />)
  await editAddress('Changed')
  await fireEvent(screen.getByLabelText('Shipping Address'), 'submitEditing')
  expect(await screen.findByText('Save failed')).toBeOnTheScreen()
  expect(router.back).not.toHaveBeenCalled()
  expect(screen.getByDisplayValue('Changed')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', {name: 'Save'}))
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
})

it('shows the load error and returns a deep link to the list when there is no history', async () => {
  const {api, renderScreen} = setupOrders()
  api.getOrder.mockRejectedValueOnce(new HttpApiError('Missing order', 404, 'not-found'))
  jest.mocked(router.canGoBack).mockReturnValueOnce(false)
  await renderScreen(<OrderDetailScreen id="999" />)
  expect(await screen.findByText('Missing order (not-found)')).toBeOnTheScreen()
  await fireEvent.press(screen.getByLabelText('Back'))
  expect(router.replace).toHaveBeenCalledWith('/')
})

it('keeps edits on Cancel and leaves only after confirming Discard in the app bar', async () => {
  const {renderScreen} = setupOrders()
  await renderScreen(<OrderDetailScreen id="1" />)
  await editAddress('Changed')
  await fireEvent.press(screen.getByLabelText('Back'))
  await fireEvent.press(await screen.findByText('Cancel'))
  expect(router.back).not.toHaveBeenCalled()
  expect(screen.getByDisplayValue('Changed')).toBeOnTheScreen()
  await fireEvent.press(screen.getByLabelText('Back'))
  await fireEvent.press(await screen.findByText('Discard'))
  expect(router.back).toHaveBeenCalledTimes(1)
})

it('resumes a blocked system Back action only after the user discards edits', async () => {
  const {renderScreen} = setupOrders()
  const disable = jest.fn()
  jest.mocked(usePreventRemove).mockReturnValue(disable)
  await renderScreen(<OrderDetailScreen id="1" />)
  await editAddress('Changed')
  const [blocked, onBack] = jest.mocked(usePreventRemove).mock.calls.at(-1)!
  expect(blocked).toBe(true)
  const repeat = jest.fn()
  const event = {data: {action: {type: 'GO_BACK'}}, repeat}
  await act(async () => {
    onBack!(event)
    onBack!(event)
  })
  await fireEvent.press(await screen.findByText('Cancel'))
  expect(repeat).not.toHaveBeenCalled()
  expect(disable).not.toHaveBeenCalled()
  await act(async () => onBack!(event))
  await fireEvent.press(await screen.findByText('Discard'))
  expect(disable).toHaveBeenCalledTimes(1)
  expect(repeat).toHaveBeenCalledTimes(1)
})

it('updates the cached list without navigating again when a save finishes after leaving', async () => {
  const {api, renderScreen} = setupOrders()
  let finishSave!: () => void
  api.saveOrder.mockImplementationOnce(order => new Promise(resolve => {
    finishSave = () => resolve(order)
  }))
  const view = await renderScreen(<OrderListScreen />)
  await screen.findByText('Alice')
  await view.rerender(<OrderDetailScreen id="1" />)
  await fireEvent.press(await screen.findByText('paid'))
  await fireEvent.press(screen.getByRole('button', {name: 'Save'}))
  await screen.findByText('Saving...')

  await view.rerender(<OrderListScreen />)
  expect(screen.getByText('unpaid')).toBeOnTheScreen()
  await act(async () => finishSave())
  expect(await screen.findByText('paid')).toBeOnTheScreen()
  expect(api.listOrders).toHaveBeenCalledTimes(1)
  expect(router.back).not.toHaveBeenCalled()
  expect(router.replace).not.toHaveBeenCalled()
})
