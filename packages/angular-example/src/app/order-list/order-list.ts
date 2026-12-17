import { DestroyRef, InjectionToken, inject } from '@angular/core';
import type { OrderListFacade } from '@clean-architecture-playground/core';
import { ORDER_MANAGEMENT } from '../dependencies/order-management';

// The app renders the list itself, so its pages get renderOnce in place of render
export type AppOrderList = Omit<OrderListFacade, 'render'> & {
  /** Renders the list on the first call only: later calls resolve to that rendering. */
  renderOnce(): Promise<void>;
};

// The order list lives as long as the app, not as its page: while an order is open it keeps its orders
// and follows the orders saved there, so coming back shows the list as it was left.
// Whether coming back reloads the list is this app's decision, not core's: here it does not.
export const ORDER_LIST = new InjectionToken<AppOrderList>('ORDER_LIST', {
  providedIn: 'root',
  factory: () => {
    const { render, dispose, ...rest } = inject(ORDER_MANAGEMENT).makeOrderList();
    inject(DestroyRef).onDestroy(dispose);
    let firstRender: Promise<void> | undefined;

    return {
      ...rest,
      // A page disposing the list only stops presenting it: the list is disposed with the app
      dispose: () => {},
      renderOnce: () => (firstRender ??= render({ pageSize: 10 })),
    };
  },
});
