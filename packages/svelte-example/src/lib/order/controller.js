// Turns what the user does in the order view into order use cases
export const makeOrderController = (order, id) => ({
  initialize: () => order.render(id),
  change: (field, value) => order.changeField(field, value),
  submit: (event) => {
    // The order is saved by core, not posted by the browser
    event.preventDefault()
    return order.save()
  },
  close: () => order.close(),
  // Asked however the user leaves the order, e.g. by the browser's back button
  confirmLeaving: () => order.confirmClose(),
})
