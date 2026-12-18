// Adapts the order view's input to the order facade
export const OrderController = (order, id) => ({
  initialize: () => order.render(id),
  change: ({target: {name, value}}) => order.changeField(name, value),
  save: () => order.save(),
  close: () => order.close(),
  confirmLeaving: () => order.confirmClose(),
})
