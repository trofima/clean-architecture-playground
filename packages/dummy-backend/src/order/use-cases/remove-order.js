// Presents through: presentOrderRemoved(id), presentOrderNotFound(id)
export const makeRemoveOrder = ({orderStore, presenter}) => async (id) => {
  if (!await orderStore.removeOrder(id)) presenter.presentOrderNotFound(id)
  else presenter.presentOrderRemoved(id)
}
