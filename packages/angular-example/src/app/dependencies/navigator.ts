import { Injectable, inject } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, Router } from '@angular/router';
import { Location } from '@angular/common';
import type { Navigator } from '@clean-architecture-playground/core';
import { filter, firstValueFrom } from 'rxjs';

// Marks history entries the app pushed itself, so close() knows going back stays inside the app.
// Kept in history.state by the browser, so it survives back/forward and reload.
const IN_APP_STATE = 'inApp';

// Core is told when navigating fails, to tell the user: the navigation then rejects with why it failed.
// A navigation the user did not confirm is not a failure.
@Injectable({
  providedIn: 'root',
})
export class AngularNavigator implements Navigator {
  readonly #router = inject(Router);
  readonly #location = inject(Location);

  async openOrder(id: string) {
    await this.#navigate(() => this.#router.navigate(['/orders', id], { state: { [IN_APP_STATE]: true } }));
  }

  async close() {
    const state = this.#location.getState() as Record<string, unknown> | null;
    if (state?.[IN_APP_STATE]) await this.#navigate(() => this.#location.back());
    else await this.#navigate(() => this.#router.navigateByUrl('/', { replaceUrl: true }));
  }

  // The outcome of a navigation comes as a router event: going back has no other, as the router starts it on popstate
  async #navigate(start: () => unknown) {
    const outcome = firstValueFrom(this.#router.events.pipe(filter(isOutcome)));
    void start();
    const event = await outcome;
    if (event instanceof NavigationError) throw event.error;
  }
}

const isOutcome = (event: unknown) =>
  event instanceof NavigationEnd ||
  event instanceof NavigationCancel ||
  event instanceof NavigationSkipped ||
  event instanceof NavigationError;
