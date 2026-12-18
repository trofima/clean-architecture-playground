// Adapts the order list view's input to the order list facade.
// Order-specific handlers read the order id from the `data-order-id` of the element they are bound to
export const makeOrderListController = (orderList) => {
  const orderIdOf = ({currentTarget}) => currentTarget.dataset.orderId

  return {
    initialize: () => orderList.render(),
    refresh: () => orderList.update({refresh: true}),
    loadMore: () => orderList.update(),
    open: (event) => orderList.openOrder(orderIdOf(event)),
    openByKey: (event) => {
      // Keys pressed on nested controls (e.g. the delete button) are theirs
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      return orderList.openOrder(orderIdOf(event))
    },
    remove: (event) => {
      // The delete button lives inside the clickable order row
      event.stopPropagation()
      return orderList.removeOrder(orderIdOf(event))
    },
  }
}
