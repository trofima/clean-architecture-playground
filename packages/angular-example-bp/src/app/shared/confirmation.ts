import { Component, Injectable, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

export interface ConfirmationRequest {
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'danger' | 'warning';
}

@Component({
  selector: 'app-confirmation-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ request.title }}</h2>
    <mat-dialog-content>{{ request.message }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton [mat-dialog-close]="false">Cancel</button>
      <button matButton="filled" [class.danger]="request.tone === 'danger'" [mat-dialog-close]="true" cdkFocusInitial>
        {{ request.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
})
export class ConfirmationDialog {
  protected readonly request = inject<ConfirmationRequest>(MAT_DIALOG_DATA);
}

/** Asks the user to confirm an action in a dialog. */
@Injectable({ providedIn: 'root' })
export class Confirmation {
  readonly #dialog = inject(MatDialog);

  async ask(request: ConfirmationRequest): Promise<boolean> {
    const dialog = this.#dialog.open<ConfirmationDialog, ConfirmationRequest, boolean>(ConfirmationDialog, {
      data: request,
      width: '420px',
      role: 'alertdialog',
    });
    return (await firstValueFrom(dialog.afterClosed())) === true;
  }
}
