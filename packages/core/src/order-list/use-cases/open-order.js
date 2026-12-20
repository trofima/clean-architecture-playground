import {assertOrderAvailable} from '../assert-order-available.js'

export const makeOpenOrder = ({orderList, navigator, notifier}) => async (id) => {
  assertOrderAvailable(orderList, id)
  try {
    await navigator.openOrder(id)
  } catch (error) {
    notifier.notify({type: 'error', message: error.message})
  }
}
