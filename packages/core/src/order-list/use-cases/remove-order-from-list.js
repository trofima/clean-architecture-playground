import {OrderListPresentation} from '../order-list-presentation.js'
import {assertOrderAvailable} from '../assert-order-available.js'

export const RemoveOrderFromList = ({presentation, dataStore, notifier}) => async (id) => {
  assertOrderAvailable(presentation, id)
  try {
    const confirmed = await notifier.confirm('Are you sure you want to remove this order?', {type: 'danger'})
    if (confirmed) {
      presentation.update(OrderListPresentation.setOrderUpdating, {id, updating: true})
      await dataStore.remove('order', id)
      presentation.update(OrderListPresentation.removeOrder, id)
    }
  } catch ({message}) {
    presentation.update(OrderListPresentation.setOrderUpdating, {id, updating: false})
    notifier.showNotification({type: 'error', message})
  }
}
