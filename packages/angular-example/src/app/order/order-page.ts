import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  createEnvironmentInjector,
  effect,
  inject,
  input,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import type { EditableOrderField, OrderPresentation } from '@clean-architecture-playground/core';
import { Integration, IntegrationParts, injectIntegration } from '../common/inject-integration';
import { ORDER_MANAGEMENT, OrderManagementInstance } from '../dependencies/order-management';
import { presentOrder } from './presenter';

@Component({
  selector: 'app-order-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage {
  // Bound from the route's ?id= query param
  readonly id = input.required<string>();

  protected readonly integration = signal<Integration<OrderViewModel, OrderController> | undefined>(undefined);

  constructor() {
    const orderManagement = inject(ORDER_MANAGEMENT);
    const environment = inject(EnvironmentInjector);

    // The router reuses this page when only ?id= changes, so every id gets its own integration,
    // living in its own injection context until the next id or until the page is destroyed
    effect((onCleanup) => {
      const id = this.id();
      const scope = createEnvironmentInjector([], environment);
      untracked(() => this.integration.set(
        runInInjectionContext(scope, () => injectIntegration(makeOrderIntegration(orderManagement, id))),
      ));
      onCleanup(() => scope.destroy());
    });
  }
}

const makeOrderIntegration = (
  orderManagement: OrderManagementInstance,
  id: string,
) => (): IntegrationParts<OrderPresentation, OrderViewModel, OrderController> => {
  const order = orderManagement.makeOrder();
  const controller: OrderController = {
    change: (event: Event) => {
      const target = (event.currentTarget ?? event.target) as HTMLInputElement | HTMLSelectElement;
      order.changeField(target.name as EditableOrderField, target.value);
    },
    close: () => order.close(),
    save: () => order.save(),
  };

  return {
    controller,
    presentation: order.presentation,
    present: (presentation) => presentOrder(presentation) as OrderViewModel,
    initialize: () => order.render(id),
    dispose: () => order.dispose(),
  };
};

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
  change(event: Event): void;
  close(): Promise<void>;
  save(): Promise<void>;
}
