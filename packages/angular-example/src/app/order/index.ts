import { ChangeDetectionStrategy, Component, Inject, Input, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { useIntegration } from '../common/integration';
import { ORDER_MANAGEMENT, OrderManagementInstance } from '../dependencies/order-management';
import { presentOrder } from './presenter';

export interface OrderFieldError {
  code: string;
  message: string;
}

export interface OrderDataViewModel {
  id: string;
  user: string;
  billingAddress: string;
  createdDate: string;
  updatedDate: string;
  sum: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  shippingAddress: string;
}

export interface OrderViewModel {
  state: 'loading' | 'content' | 'error';
  backButton: { label: string; disabled: boolean };
  saveButton: { label: string; disabled: boolean };
  disabled: boolean;
  data?: OrderDataViewModel;
  fieldErrors: Partial<Record<'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress', OrderFieldError>>;
  error?: { title: string; description: string };
}

export interface OrderController {
  initialize(): Promise<void>;
  change(event: Event): void;
  close(): Promise<void>;
  save(): Promise<void>;
}

@Component({
  selector: 'app-order-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './view.html',
  styleUrl: './view.css',
})
export class OrderPage implements OnInit {
  // Bound from the route's ?id= query param
  @Input({ required: true, alias: 'id' }) orderId!: string;

  viewModel$!: Observable<OrderViewModel>;
  controller!: OrderController;

  constructor(@Inject(ORDER_MANAGEMENT) orderManagement: OrderManagementInstance) {
    this.#orderManagement = orderManagement;
  }

  ngOnInit() {
    const makeOrderIntegration = (id: string) => {
      const order = this.#orderManagement.makeOrder();

      const controller: OrderController = {
        initialize: () => order.render(id),
        change: (event: Event) => {
          const target = (event.currentTarget ?? event.target) as HTMLInputElement | HTMLSelectElement;
          order.changeField(target.name as 'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress', target.value);
        },
        close: () => order.close(),
        save: () => order.save(),
      };

      return {
        controller,
        presentation: order.presentation,
        present: presentOrder,
        dispose: () => order.dispose(),
      };
    };

    const { viewModel$, controller } = useIntegration(makeOrderIntegration, this.orderId);
    this.viewModel$ = viewModel$;
    this.controller = controller;
  }

  #orderManagement: OrderManagementInstance;
}
