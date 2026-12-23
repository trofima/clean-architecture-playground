import { Component, DestroyRef, inject, input, inputBinding } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { OrderDetail } from './order-detail';
import type { HasUnsavedChanges } from './unsaved-changes.guard';

// Route component for /orders/:id: opens OrderDetail in a Material modal on top of the still-rendered order list,
// reactively binding the route's :id param into the dialog via inputBinding.
@Component({
  selector: 'app-order-modal',
  template: '',
})
export class OrderModal implements HasUnsavedChanges {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();

  readonly #dialogRef = inject(MatDialog).open(OrderDetail, {
    bindings: [inputBinding('id', this.id)],
    disableClose: true,
    // The route owns the modal lifecycle: closing must wait for unsavedChangesGuard confirmation and route teardown
    closeOnNavigation: false,
    width: '760px',
    maxWidth: '95vw',
    maxHeight: '90vh',
    autoFocus: 'dialog',
  });

  readonly hasUnsavedChanges = () => this.#dialogRef.componentInstance.hasUnsavedChanges();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#dialogRef.close());
  }
}
