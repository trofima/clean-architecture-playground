import { inject } from '@angular/core';
import { withNavigationErrorHandler } from '@angular/router';
import { Notifications } from './notifications';

/**
 * Tells the user when a navigation fails, such as when the code of the page cannot be loaded.
 * Use with `resolveNavigationPromiseOnError`, so a failed navigation resolves to false instead of rejecting.
 */
export const withNavigationErrorNotifications = () =>
  withNavigationErrorHandler(({ error }: { error: unknown }) => {
    // Loaded with the app, not on demand: when the page's code cannot be loaded, this code could not be either
    inject(Notifications).error(error instanceof Error ? error.message : String(error));
  });
