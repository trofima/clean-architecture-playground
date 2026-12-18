// Presents through: presentOrder(order), presentOrderNotFound(id)
export const makeGetOrder = ({orderStore, presenter}) => async (id) => {
  const order = await orderStore.findOrder(id)
  if (!order) presenter.presentOrderNotFound(id)
  else presenter.presentOrder(order)
}
