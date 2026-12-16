import { Location } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

// Marks history entries the app pushed itself, so back() knows going back stays inside the app.
// The browser keeps it in history.state, so it survives back/forward and reload.
const IN_APP = 'inApp';

@Injectable({ providedIn: 'root' })
export class AppNavigator {
  readonly #router = inject(Router);
  readonly #location = inject(Location);

  async openOrder(id: string) {
    await this.#router.navigate(['/orders', id], { state: { [IN_APP]: true } });
  }

  /** Goes back to the page the user came from, or to the order list when they came by a direct link. */
  async back() {
    const state = this.#location.getState() as Record<string, unknown> | null;
    if (state?.[IN_APP]) this.#location.back();
    else await this.#router.navigateByUrl('/', { replaceUrl: true });
  }
}
