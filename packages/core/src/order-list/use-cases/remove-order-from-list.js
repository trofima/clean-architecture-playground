import {OrderListPresentation} from '../order-list-presentation.js'
import {assertOrderAvailable} from '../assert-order-available.js'

export const RemoveOrderFromList = ({presentation, dataStore, notifier}) => async (id) => {
  assertOrderAvailable(presentation, id)
  const isStillListed = () => presentation.get(OrderListPresentation.hasOrder, id)
  try {
    const confirmed = await notifier.confirm('Are you sure you want to remove this order?', {type: 'danger'})
    if (!confirmed || !isStillListed()) return
    presentation.update(OrderListPresentation.setOrderUpdating, {id, updating: true})
    await dataStore.remove('order', id)
    if (isStillListed()) presentation.update(OrderListPresentation.removeOrder, id)
  } catch ({message}) {
    if (isStillListed()) presentation.update(OrderListPresentation.setOrderUpdating, {id, updating: false})
    notifier.showNotification({type: 'error', message})
  }
}
