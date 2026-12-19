// Turns what the user does in the order list view into order list use cases.
// Order handlers read the order id from the `data-order-id` of the element they are attached to.
export const makeOrderListController = (orderList) => {
  const orderIdOf = ({currentTarget}) => currentTarget.dataset.orderId

  return {
    initialize: () => orderList.renderOnce(),
    refresh: () => orderList.update({refresh: true}),
    loadMore: () => orderList.update(),
    open: (event) => orderList.openOrder(orderIdOf(event)),
    openByKey: (event) => {
      // Keys pressed on controls nested in the row (the delete button) are theirs
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
      // Space would scroll the page too
      event.preventDefault()
      return orderList.openOrder(orderIdOf(event))
    },
    remove: (event) => {
      // The delete button sits inside the clickable order row: its click must not open the order too
      event.stopPropagation()
      return orderList.removeOrder(orderIdOf(event))
    },
  }
}
