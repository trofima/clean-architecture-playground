import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import type { Navigator } from '@clean-architecture-playground/core';

// Marks history entries the app pushed itself, so close() knows going back stays inside the app.
// Kept in history.state by the browser, so it survives back/forward and reload.
const IN_APP_STATE = 'inApp';

@Injectable({
  providedIn: 'root',
})
export class AngularNavigator implements Navigator {
  readonly #router = inject(Router);
  readonly #location = inject(Location);

  async open(url: string) {
    await this.#router.navigateByUrl(url, { state: { [IN_APP_STATE]: true } });
  }

  async openModal(url: string) {
    await this.open(url);
  }

  async close() {
    const state = this.#location.getState() as Record<string, unknown> | null;
    if (state?.[IN_APP_STATE]) this.#location.back();
    else await this.#router.navigateByUrl('/', { replaceUrl: true });
  }
}
