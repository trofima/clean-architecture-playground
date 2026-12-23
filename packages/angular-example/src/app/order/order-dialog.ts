import { ChangeDetectionStrategy, Component, effect, inject, viewChildren } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInput, MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import type { EditableOrderField, OrderPresentation } from '@clean-architecture-playground/core';
import { IntegrationParts, injectIntegration } from '../common/inject-integration';
import { ORDER_MANAGEMENT, OrderManagementInstance } from '../dependencies/order-management';
import { OrderController, makeOrderController } from './controller';
import { presentOrder } from './presenter';

export interface OrderDialogData {
  id: string;
}

@Component({
  selector: 'app-order-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-dialog.html',
  styleUrl: './order-dialog.css',
})
export class OrderDialog {
  readonly id = inject<OrderDialogData>(MAT_DIALOG_DATA).id;

  protected readonly integration = injectIntegration(makeOrderIntegration(inject(ORDER_MANAGEMENT), this.id));

  // Material shows a field's mat-error only while the field is in an error state:
  // here that is whenever the view model has an error for the field
  private readonly inputs = viewChildren(MatInput);
  private readonly selects = viewChildren(MatSelect);
  protected readonly errorMatcher = (error: unknown): ErrorStateMatcher => (error ? invalidState : validState);

  constructor() {
    const dialogRef = inject<MatDialogRef<OrderDialog>>(MatDialogRef);

    // MatInput re-checks its error state by itself only for Angular forms controls,
    // and these fields are bound to the view model instead
    effect(() => {
      this.integration.viewModel();
      for (const field of [...this.inputs(), ...this.selects()]) field.updateErrorState();
    });

    // Backdrop clicks and Escape close through the controller, respecting the disabled close state while busy
    dialogRef
      .backdropClick()
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (!this.integration.viewModel().closeButton.disabled) void this.integration.controller.close();
      });
    dialogRef
      .keydownEvents()
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!this.integration.viewModel().closeButton.disabled) void this.integration.controller.keydown(event);
      });
  }

  /** Asked by the route before the order is left: core asks to confirm losing changes. */
  confirmClose(): Promise<boolean> {
    return this.integration.controller.confirmClose();
  }
}

const invalidState: ErrorStateMatcher = { isErrorState: () => true };
const validState: ErrorStateMatcher = { isErrorState: () => false };

const makeOrderIntegration = (
  orderManagement: OrderManagementInstance,
  id: string,
) => (): IntegrationParts<OrderPresentation, OrderViewModel, OrderController> => {
  const order = orderManagement.makeOrder();
  const controller = makeOrderController(order);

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
  closeButton: { label: string; disabled: boolean };
  saveButton: { label: string; disabled: boolean };
  disabled: boolean;
  data?: OrderDataViewModel;
  fieldErrors: Partial<Record<EditableOrderField, OrderFieldError>>;
  error?: { title: string; description: string };
}
