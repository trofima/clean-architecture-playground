// The order list lives as long as the app, not as its page: while an order is open it keeps its orders
// and follows the orders saved there, so coming back shows the list as it was left.
// Whether coming back reloads the list is this app's decision, not core's: here it does not.
export const makeAppOrderList = (orderManagement) => {
  const {render, ...orderList} = orderManagement.makeOrderList()
  let rendering

  return {
    ...orderList,
    // Renders the list on the first call only: later calls resolve to that rendering
    renderOnce: () => rendering ??= render(),
  }
}
