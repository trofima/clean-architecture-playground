import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Fetch is HttpClient's backend by default: the stores talk to the dummy backend through it
    provideHttpClient(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withRouterConfig({
        // A back navigation the user did not confirm leaves the browser history as it was
        canceledNavigationResolution: 'computed',
        // A failed navigation is not an uncaught error: the navigator tells core, which tells the user
        resolveNavigationPromiseOnError: true,
      }),
    ),
  ],
};
