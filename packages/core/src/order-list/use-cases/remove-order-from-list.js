import {OrderList} from '../order-list.js'
import {assertOrderAvailable} from '../assert-order-available.js'

export const makeRemoveOrderFromList = ({orderList, orderStore, notifier, prompter}) => async (id) => {
  assertOrderAvailable(orderList, id)
  const isStillListed = () => orderList.get(OrderList.hasOrder, id)
  try {
    const confirmed = await prompter.confirm('Are you sure you want to remove this order?', {type: 'danger'})
    if (!confirmed || !isStillListed()) return
    orderList.update(OrderList.setOrderUpdating, {id, updating: true})
    await orderStore.removeOrder(id)
    if (isStillListed()) orderList.update(OrderList.removeOrder, id)
  } catch ({message}) {
    if (isStillListed()) orderList.update(OrderList.setOrderUpdating, {id, updating: false})
    notifier.notify({type: 'error', message})
  }
}
