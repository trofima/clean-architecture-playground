import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'li[app-order-list-item]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-list-item.html',
  styleUrl: './order-list-item.css',
  host: {
    class: 'order-item',
    role: 'button',
    tabindex: '0',
    '[attr.data-order-id]': 'itemData().id',
    '[class.updating]': 'itemData().updating',
    '(click)': 'open.emit($event)',
    '(keydown.enter)': 'open.emit($event)',
    '(keydown.space)': 'open.emit($event)',
  },
})
export class OrderListItem {
  readonly itemData = input.required<OrderListItemViewModel>();
  // Emit the DOM events as they are: the order id is in their current target's dataset
  readonly open = output<Event>();
  readonly remove = output<Event>();
}

export interface OrderListItemViewModel {
  id: string;
  userName: string;
  createdDate: string;
  sum: string;
  paymentStatus: string;
  paymentTone: 'success' | 'pending';
  fulfillmentStatus: string;
  fulfillmentTone: 'success' | 'pending';
  updating: boolean;
}
