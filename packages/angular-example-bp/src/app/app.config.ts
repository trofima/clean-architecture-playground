import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withRouterConfig,
} from '@angular/router';
import { AppTitleStrategy } from './app-title-strategy';
import { routes } from './app.routes';
import { withNavigationErrorNotifications } from './shared/navigation-errors';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withRouterConfig({
        // A back navigation cancelled by the unsaved changes guard leaves the browser history as it was
        canceledNavigationResolution: 'computed',
        // A failed navigation is notified (see below), so whoever navigated has nothing left to handle
        resolveNavigationPromiseOnError: true,
      }),
      withNavigationErrorNotifications(),
    ),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    // Fetch is the default backend of HttpClient. In development, ng serve proxies /api to the dummy backend
    provideHttpClient(),
  ],
};
