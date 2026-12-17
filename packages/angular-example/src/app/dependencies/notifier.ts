import { Injectable, Injector, PendingTasks, inject } from '@angular/core';
import type { ConfirmationOptions, Notification, Notifier } from '@clean-architecture-playground/core';
import { firstValueFrom } from 'rxjs';
import type { ConfirmationDialogData } from '../common/confirmation-dialog';

// Core decides when to notify the user or ask them, and what to say: this decides how it looks.
// Core needs the notifier from the start, while the dialog and snack bar are needed only once something is shown:
// they are loaded then, to keep them out of the initial bundle. Loading is a pending task, so the app is not stable
// until they are shown.
@Injectable({
  providedIn: 'root',
})
export class AngularNotifier implements Notifier {
  readonly #injector = inject(Injector);
  readonly #pendingTasks = inject(PendingTasks);

  // Does not wait for the user to read it: unlike an alert, the snack bar does not block the page
  async showNotification({ message }: Notification) {
    const { MatSnackBar } = await this.#load(() => import('@angular/material/snack-bar'));
    this.#injector.get(MatSnackBar).open(message, 'Dismiss', { duration: 5000, politeness: 'assertive' });
  }

  async confirm(message: string, { type }: ConfirmationOptions) {
    const [{ MatDialog }, { ConfirmationDialog }] = await this.#load(() => Promise.all([
      import('@angular/material/dialog'),
      import('../common/confirmation-dialog'),
    ]));
    const dialog = this.#injector.get(MatDialog).open<typeof ConfirmationDialog.prototype, ConfirmationDialogData, boolean>(
      ConfirmationDialog,
      { data: { message, type }, width: '420px', role: 'alertdialog' },
    );
    return (await firstValueFrom(dialog.afterClosed())) === true;
  }

  async #load<T>(loading: () => Promise<T>): Promise<T> {
    const done = this.#pendingTasks.add();
    try {
      return await loading();
    } finally {
      done();
    }
  }
}
