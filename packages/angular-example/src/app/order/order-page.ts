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
  viewChildren,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInput, MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import type { EditableOrderField, OrderPresentation } from '@clean-architecture-playground/core';
import { Integration, IntegrationParts, injectIntegration } from '../common/inject-integration';
import { ORDER_MANAGEMENT, OrderManagementInstance } from '../dependencies/order-management';
import { presentOrder } from './presenter';

@Component({
  selector: 'app-order-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatToolbarModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage {
  // Bound from the route's ?id= query param
  readonly id = input.required<string>();

  protected readonly integration = signal<Integration<OrderViewModel, OrderController> | undefined>(undefined);

  // Material shows a field's mat-error only while the field is in an error state:
  // here that is whenever the view model has an error for the field
  private readonly fields = viewChildren(MatInput);
  protected readonly fieldErrorMatchers: Record<EditableOrderField, ErrorStateMatcher> = {
    paymentStatus: this.#fieldErrorMatcher('paymentStatus'),
    fulfillmentStatus: this.#fieldErrorMatcher('fulfillmentStatus'),
    shippingAddress: this.#fieldErrorMatcher('shippingAddress'),
  };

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

    // MatInput re-checks its error state by itself only for Angular forms controls,
    // and these fields are bound to the view model instead
    effect(() => {
      this.integration()?.viewModel();
      for (const field of this.fields()) field.updateErrorState();
    });
  }

  #fieldErrorMatcher(field: EditableOrderField): ErrorStateMatcher {
    return { isErrorState: () => !!this.integration()?.viewModel().fieldErrors[field] };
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
  fieldErrors: Partial<Record<EditableOrderField, OrderFieldError>>;
  error?: { title: string; description: string };
}

export interface OrderController {
  change(event: Event): void;
  close(): Promise<void>;
  save(): Promise<void>;
}
