import type { OrderListFacade } from '@clean-architecture-playground/core';

// Turns what the user did in the view into order list use cases.
// Item events carry the order id in their current target's dataset.
export const makeOrderListController = (
  orderList: Pick<OrderListFacade, 'update' | 'removeOrder' | 'openOrder'>,
): OrderListController => ({
  refresh: () => orderList.update({ refresh: true }),
  loadMore: () => orderList.update(),
  remove: (event) => {
    // The delete button sits inside the order row: its click must not open the order too
    event.stopPropagation();
    return orderList.removeOrder(orderIdOf(event));
  },
  open: async (event) => {
    // A key pressed on the nested delete button belongs to that button.
    if (event.type === 'keydown' && event.target !== event.currentTarget) return;
    // Opening by Space would also scroll the page
    event.preventDefault();
    return orderList.openOrder(orderIdOf(event));
  },
});

const orderIdOf = (event: Event) => (event.currentTarget as HTMLElement).dataset['orderId'] ?? '';

export interface OrderListController {
  refresh(): Promise<void>;
  loadMore(): Promise<void>;
  remove(event: Event): Promise<void>;
  open(event: Event): Promise<void>;
}
