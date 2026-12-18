import {Order} from '../order.js'

export const makeConfirmClose = ({order, notifier}) => async () => {
  if (!order.get(Order.hasChanges)) return true
  const confirmed = await notifier.confirm(
    'Changes will be lost. Are you sure you want to close this order?',
    {type: 'warning'},
  )
  if (confirmed) order.update(Order.discardChanges)
  return confirmed
}
