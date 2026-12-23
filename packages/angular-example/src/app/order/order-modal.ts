import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { OrderDialog, OrderDialogData } from './order-dialog';

// Route component for /orders/:id: opens the order in a Material modal on top of the still-rendered order list,
// and closes it when :id changes or the route is deactivated.
@Component({
  selector: 'app-order-modal',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderModal {
  #dialogRef!: MatDialogRef<OrderDialog>;

  constructor() {
    const dialog = inject(MatDialog);
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('id')!),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((id) => {
        this.#dialogRef?.close();
        this.#dialogRef = dialog.open<OrderDialog, OrderDialogData>(OrderDialog, {
          data: { id },
          disableClose: true,
          // The route owns the modal lifecycle: closing must wait for canDeactivate confirmation and route teardown
          closeOnNavigation: false,
          width: '760px',
          maxWidth: '95vw',
          maxHeight: '90vh',
          autoFocus: 'dialog',
        });
      });
    inject(DestroyRef).onDestroy(() => this.#dialogRef.close());
  }

  /** Asked by the route before the order is left: core asks to confirm losing changes. */
  confirmClose(): Promise<boolean> {
    return this.#dialogRef.componentInstance.confirmClose();
  }
}
