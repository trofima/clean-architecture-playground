import type { CanDeactivateFn } from '@angular/router';

/** Lets core confirm leaving an order however the user leaves it: by closing the modal, the browser's Back button or a link. */
export const confirmCloseGuard: CanDeactivateFn<{ confirmClose(): Promise<boolean> | boolean }> = (page) =>
  page.confirmClose();
