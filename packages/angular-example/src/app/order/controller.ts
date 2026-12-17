import type { EditableOrderField, OrderFacade } from '@clean-architecture-playground/core';

// Turns what the user did in the view into order use cases.
export const makeOrderController = (
  order: Pick<OrderFacade, 'changeField' | 'close' | 'confirmClose' | 'save'>,
): OrderController => ({
  change: (field, value) => order.changeField(field, value),
  close: () => order.close(),
  confirmClose: () => order.confirmClose(),
  submit: (event) => {
    // The order is saved by core, not posted by the browser
    event.preventDefault();
    return order.save();
  },
});

export interface OrderController {
  change(field: EditableOrderField, value: string): void;
  close(): Promise<void>;
  /** Asks to confirm leaving the order however the user leaves it, e.g. by the browser's back button. */
  confirmClose(): Promise<boolean>;
  submit(event: Event): Promise<void>;
}
