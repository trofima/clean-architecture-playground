import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { AppTitleStrategy } from './app-title-strategy';
import { routes } from './app.routes';
import { fakeBackendInterceptor } from './backend/fake-backend.interceptor';
import { withNavigationErrorNotifications } from './shared/navigation-errors';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Coming back to the list restores where it was scrolled to
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withRouterConfig({
        // A back navigation cancelled by the unsaved changes guard leaves the browser history as it was
        canceledNavigationResolution: 'computed',
        // A failed navigation is notified (see below), so whoever navigated has nothing left to handle
        resolveNavigationPromiseOnError: true,
      }),
      withNavigationErrorNotifications(),
    ),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideHttpClient(withFetch(), withInterceptors([fakeBackendInterceptor])),
  ],
};
