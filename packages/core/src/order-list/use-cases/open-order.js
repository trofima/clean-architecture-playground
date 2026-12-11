import {assertOrderAvailable} from '../assert-order-available.js'

export const OpenOrder = ({presentation, navigator, notifier}) => async (id) => {
  assertOrderAvailable(presentation, id)
  try {
    await navigator.open(`/order?id=${id}`)
  } catch (error) {
    notifier.showNotification({type: 'error', message: error.message})
  }
}
