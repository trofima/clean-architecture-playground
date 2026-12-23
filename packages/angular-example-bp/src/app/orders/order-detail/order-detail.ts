import { hasModifierKey } from '@angular/cdk/keycodes';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormField, FormRoot, disabled, form, requiredError, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@angular/material/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { filter, firstValueFrom } from 'rxjs';
import { AppNavigator } from '../../shared/app-navigator';
import { Notifications } from '../../shared/notifications';
import { type Order, type OrderChanges, fulfillmentStatuses, paymentStatuses } from '../data-access/order';
import { OrdersApi, toApiError } from '../data-access/orders-api';
import { OrderListStore } from '../order-list/order-list.store';
import type { HasUnsavedChanges } from './unsaved-changes.guard';

@Component({
  selector: 'app-order-detail',
  imports: [
    CurrencyPipe,
    DatePipe,
    FormField,
    FormRoot,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.css',
  // Field errors show as soon as a field is changed, not once it is left
  providers: [{ provide: ErrorStateMatcher, useClass: ShowOnDirtyErrorStateMatcher }],
})
export class OrderDetail implements HasUnsavedChanges {
  /** Bound from the `:id` route param through OrderModal's inputBinding. */
  readonly id = input.required<string>();

  readonly #api = inject(OrdersApi);
  readonly #orderList = inject(OrderListStore);
  readonly #navigator = inject(AppNavigator);
  readonly #notifications = inject(Notifications);
  readonly #destroyRef = inject(DestroyRef);

  protected readonly paymentStatuses = paymentStatuses;
  protected readonly fulfillmentStatuses = fulfillmentStatuses;

  // Reloads whenever the id changes, cancelling the request for the previous one
  protected readonly order = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) => this.#api.getOrder(id),
  });

  protected readonly loadError = computed(() => {
    const error = this.order.error();
    return error && toApiError(error);
  });

  // The edited copy of the order: starts over from every loaded order
  readonly #changes = linkedSignal<OrderChanges>(() =>
    this.order.hasValue() ? pickChanges(this.order.value()) : emptyChanges,
  );

  protected readonly orderForm = form(
    this.#changes,
    (order) => {
      validate(order.shippingAddress, ({ value }) =>
        value().trim() ? undefined : requiredError({ message: 'Shipping address is required' }),
      );
      disabled(order, { when: () => this.saving() });
    },
    { submission: { action: () => this.#save() } },
  );

  protected readonly saving = computed(() => this.orderForm().submitting());

  protected readonly busy = computed(() => this.order.isLoading() || this.saving());

  protected readonly canSave = computed(
    () => this.hasUnsavedChanges() && this.orderForm().valid() && !this.saving(),
  );

  readonly hasUnsavedChanges = computed(
    () => this.order.hasValue() && !areSame(pickChanges(this.order.value()), this.#changes()),
  );

  constructor() {
    const dialogRef = inject<MatDialogRef<OrderDetail>>(MatDialogRef);

    // Backdrop clicks and Escape close through navigation so unsavedChangesGuard confirms leaving
    dialogRef
      .backdropClick()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.close());
    dialogRef
      .keydownEvents()
      .pipe(
        filter((event) => event.key === 'Escape' && !hasModifierKey(event)),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        event.preventDefault();
        this.close();
      });
  }

  /** Closing with unsaved changes is confirmed by the route's unsaved changes guard. */
  protected close() {
    if (!this.busy()) void this.#navigator.back();
  }

  async #save() {
    if (!this.order.hasValue() || !this.hasUnsavedChanges()) return undefined;
    const id = this.id();
    try {
      const saved = await firstValueFrom(this.#api.saveOrder({ ...this.order.value(), ...this.#changes() }));
      this.#orderList.applySavedOrder(saved);
      // The user may have left the order while it was saving: the modal is gone or shows another order by now
      if (this.#destroyRef.destroyed || this.id() !== id) return undefined;
      // The form now shows the order as saved, so leaving it loses nothing
      this.order.set(saved);
      await this.#navigator.back();
    } catch (failure) {
      this.#notifications.error(toApiError(failure).message);
    }
    return undefined;
  }
}

const emptyChanges: OrderChanges = { paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: '' };

const pickChanges = ({ paymentStatus, fulfillmentStatus, shippingAddress }: Order): OrderChanges => ({
  paymentStatus,
  fulfillmentStatus,
  shippingAddress,
});

const areSame = (one: OrderChanges, other: OrderChanges) =>
  (Object.keys(one) as (keyof OrderChanges)[]).every((field) => one[field] === other[field]);
