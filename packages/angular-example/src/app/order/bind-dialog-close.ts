import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialogRef } from '@angular/material/dialog';
import type { OrderController } from './controller';

// Material must go through the same close decision as the Close button.
export function bindDialogClose(controller: Pick<OrderController, 'close' | 'keydown'>, isDisabled: () => boolean) {
  const dialog = inject(MatDialogRef);
  dialog.backdropClick().pipe(takeUntilDestroyed()).subscribe(() => {
    if (!isDisabled()) void controller.close();
  });
  dialog.keydownEvents().pipe(takeUntilDestroyed()).subscribe((event) => {
    if (!isDisabled()) void controller.keydown(event);
  });
}
