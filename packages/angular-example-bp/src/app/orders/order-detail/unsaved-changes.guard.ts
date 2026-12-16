import { inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import { Confirmation } from '../../shared/confirmation';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** Asks before leaving a page with unsaved changes, however the user leaves it. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) =>
  !page.hasUnsavedChanges() ||
  inject(Confirmation).ask({
    title: 'Discard changes?',
    message: 'Changes will be lost. Are you sure you want to close this order?',
    confirmLabel: 'Discard',
    tone: 'warning',
  });
