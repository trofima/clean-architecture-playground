import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class Notifications {
  readonly #snackBar = inject(MatSnackBar);

  error(message: string) {
    this.#snackBar.open(message, 'Dismiss', { duration: 5000, politeness: 'assertive' });
  }
}
