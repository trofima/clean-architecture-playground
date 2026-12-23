import type { EditableOrderField, OrderFacade } from '@clean-architecture-playground/core';

// Turns what the user did in the view into order use cases.
export const makeOrderController = (
  order: Pick<OrderFacade, 'changeField' | 'close' | 'confirmClose' | 'save'>,
): OrderController => ({
  change: (field, value) => order.changeField(field, value),
  close: () => order.close(),
  confirmClose: () => order.confirmClose(),
  keydown: (event) => {
    if (event.key !== 'Escape' || hasModifierKey(event)) return;
    event.preventDefault();
    return order.close();
  },
  submit: (event) => {
    // The order is saved by core, not posted by the browser
    event.preventDefault();
    return order.save();
  },
});

const hasModifierKey = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

export interface OrderController {
  change(field: EditableOrderField, value: string): void;
  close(): Promise<void>;
  /** Asks to confirm leaving the order however the user leaves it, e.g. by the browser's back button. */
  confirmClose(): Promise<boolean>;
  /** Closes the order when Escape is pressed without modifier keys. */
  keydown(event: KeyboardEvent): Promise<void> | undefined;
  submit(event: Event): Promise<void>;
}
