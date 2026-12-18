// Adapts the order view's input to the order facade
export const makeOrderController = (order, id) => ({
  initialize: () => order.render(id),
  change: ({target: {name, value}}) => order.changeField(name, value),
  submit: (event) => {
    // The order is saved by core, not posted by the browser
    event.preventDefault()
    return order.save()
  },
  close: () => order.close(),
  confirmLeaving: () => order.confirmClose(),
})
