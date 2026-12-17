import { Injectable, InjectionToken, Injector, PendingTasks, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { ConfirmationOptions, Notification, Notifier } from '@clean-architecture-playground/core';
import { firstValueFrom } from 'rxjs';
import type { ConfirmationDialogData } from '../common/confirmation-dialog';

const loadConfirmationDialog = () => Promise.all([
  import('@angular/material/dialog'),
  import('../common/confirmation-dialog'),
]);

/** Loads the code of the confirmation dialog, which is needed only once the user is asked. */
export const LOAD_CONFIRMATION_DIALOG = new InjectionToken<typeof loadConfirmationDialog>('LOAD_CONFIRMATION_DIALOG', {
  providedIn: 'root',
  factory: () => loadConfirmationDialog,
});

// Core decides when to notify the user or ask them, and what to say: this decides how it looks.
// The snack bar is loaded with the app: it is how failures are told, failing to load code included.
// The dialog is loaded once the user is asked, to keep it out of the initial bundle. Loading is a pending task,
// so the app is not stable until it is shown.
@Injectable({
  providedIn: 'root',
})
export class AngularNotifier implements Notifier {
  readonly #injector = inject(Injector);
  readonly #pendingTasks = inject(PendingTasks);
  readonly #snackBar = inject(MatSnackBar);
  readonly #loadConfirmationDialog = inject(LOAD_CONFIRMATION_DIALOG);

  // Does not wait for the user to read it: unlike an alert, the snack bar does not block the page
  async showNotification({ message }: Notification) {
    this.#snackBar.open(message, 'Dismiss', { duration: 5000, politeness: 'assertive' });
  }

  async confirm(message: string, { type }: ConfirmationOptions) {
    const done = this.#pendingTasks.add();
    let loaded: Awaited<ReturnType<typeof loadConfirmationDialog>>;
    try {
      loaded = await this.#loadConfirmationDialog();
    } catch (error) {
      // The user cannot confirm without the dialog: tell them why, and take it as not confirmed, so nothing is lost
      await this.showNotification({ type: 'error', message: error instanceof Error ? error.message : String(error) });
      return false;
    } finally {
      done();
    }

    const [{ MatDialog }, { ConfirmationDialog }] = loaded;
    const dialog = this.#injector.get(MatDialog).open<typeof ConfirmationDialog.prototype, ConfirmationDialogData, boolean>(
      ConfirmationDialog,
      { data: { message, type }, width: '420px', role: 'alertdialog' },
    );
    return (await firstValueFrom(dialog.afterClosed())) === true;
  }
}
