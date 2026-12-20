import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { Notification, Notifier } from '@clean-architecture-playground/core';

// Core decides when to notify the user and what to say: this decides how it looks.
// The snack bar is loaded with the app: it is how failures are told, failing to load code included.
@Injectable({
  providedIn: 'root',
})
export class AngularNotifier implements Notifier {
  readonly #snackBar = inject(MatSnackBar);

  // Does not wait for the user to read it: unlike an alert, the snack bar does not block the page
  async notify({ message }: Notification) {
    this.#snackBar.open(message, 'Dismiss', { duration: 5000, politeness: 'assertive' });
  }
}
