import { Injectable, InjectionToken, Injector, PendingTasks, inject } from '@angular/core';
import type { ConfirmationOptions, Prompter } from '@clean-architecture-playground/core';
import { firstValueFrom } from 'rxjs';
import type { ConfirmationDialogData } from '../common/confirmation-dialog';
import { AngularNotifier } from './notifier';

const loadConfirmationDialog = () => Promise.all([
  import('@angular/material/dialog'),
  import('../common/confirmation-dialog'),
]);

/** Loads the code of the confirmation dialog, which is needed only once the user is asked. */
export const LOAD_CONFIRMATION_DIALOG = new InjectionToken<typeof loadConfirmationDialog>('LOAD_CONFIRMATION_DIALOG', {
  providedIn: 'root',
  factory: () => loadConfirmationDialog,
});

// Core decides when to ask the user and what: this decides how it looks.
// The dialog is loaded once the user is asked, to keep it out of the initial bundle. Loading is a pending task,
// so the app is not stable until it is shown.
@Injectable({
  providedIn: 'root',
})
export class AngularPrompter implements Prompter {
  readonly #injector = inject(Injector);
  readonly #pendingTasks = inject(PendingTasks);
  readonly #notifier = inject(AngularNotifier);
  readonly #loadConfirmationDialog = inject(LOAD_CONFIRMATION_DIALOG);

  async confirm(message: string, { type }: ConfirmationOptions) {
    const loaded = await this.#loadDialog();
    // The user cannot confirm without the dialog: take it as not confirmed, so nothing is lost
    if (!loaded) return false;

    const [{ MatDialog }, { ConfirmationDialog }] = loaded;
    const dialog = this.#injector.get(MatDialog).open<typeof ConfirmationDialog.prototype, ConfirmationDialogData, boolean>(
      ConfirmationDialog,
      { data: { message, type }, width: '420px', role: 'alertdialog' },
    );
    return (await firstValueFrom(dialog.afterClosed())) === true;
  }

  // Resolves to the dialog code, or to nothing when it fails to load, having told the user why
  async #loadDialog() {
    const done = this.#pendingTasks.add();
    try {
      return await this.#loadConfirmationDialog();
    } catch (error) {
      await this.#notifier.notify({ type: 'error', message: error instanceof Error ? error.message : String(error) });
      return undefined;
    } finally {
      done();
    }
  }
}
