import type { CanDeactivateFn } from '@angular/router';

/** Lets core confirm leaving an order however the user leaves it: by the Back button, the browser's or a link. */
export const confirmCloseGuard: CanDeactivateFn<{ confirmClose(): Promise<boolean> | boolean }> = (page) =>
  page.confirmClose();
