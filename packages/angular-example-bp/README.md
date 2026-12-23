# angular-example-bp

The same order management app as [angular-example](../angular-example), built the conventional Angular way: no [core](../core), just the framework and its ecosystem as the Angular docs and community recommend them at the end of 2026.

It exists to compare the two approaches on the same features: the order list (paging, refresh, removal) and the order page (loading by id, editing with validation, saving, closing with unsaved changes).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Angular 22: standalone components, zoneless, signals, OnPush by default, `inject()`, built-in control flow |
| List state | [NgRx SignalStore](https://ngrx.io/guide/signals) (`withState`, `withComputed`, `withMethods`, `rxMethod`) |
| Order loading | `rxResource` keyed by the `:id` route param (bound with `withComponentInputBinding`) |
| Editing | [Signal Forms](https://angular.dev/guide/forms/signals) (`form`, `validate`, `disabled`, `[formField]`, `[formRoot]` submission) over a `linkedSignal` copy of the order |
| Data | `HttpClient` against the REST API of [dummy-backend](../dummy-backend), proxied by `ng serve` ([proxy.conf.json](proxy.conf.json)) |
| UI | Angular Material: table, form fields, select, dialog (order modal via `inputBinding`, confirmations), snack bar (errors) |
| Navigation | Nested lazy routes (`OrderModal` child route over `OrderList`), a `CanDeactivate` guard for unsaved changes, a custom `TitleStrategy` |
| Unit tests | Vitest through `ng test`, TestBed, Material component harnesses, `HttpTestingController`, `RouterTestingHarness` |
| E2E tests | Playwright |
| Lint | angular-eslint + typescript-eslint |

## Structure

```
src/app/
  orders/
    data-access/      API models and the OrdersApi service
    order-list/       list page + OrderListStore (root SignalStore)
    order-detail/     order modal route + OrderDetail dialog + unsaved changes guard
    ui/               presentational components
    testing/          test fixtures
  shared/             confirmation dialog, notifications, navigation
```

The orders and users come from [dummy-backend](../dummy-backend), the same backend angular-example uses, so both apps show the same data. In development `ng serve` proxies `/api` to it on `http://localhost:3001`: start it first with `npm start` in its package.

## Differences from angular-example

The behavior is the same, with these changes:

- Confirmations and error notifications use Material dialogs and snack bars, not `window.confirm` and `window.alert`.
- Unsaved changes are confirmed by a route guard, so leaving by the browser's back button asks too, not only the Back button.
- The order url is `/orders/:id` instead of `/order?id=`.
- The list is a route of its own. Its state lives in a root store, so coming back from an order shows it as it was, without reloading.
- Sums are formatted with the `currency` pipe (`$1,234.50`).

## Scripts

```bash
npm start          # ng serve on http://localhost:4200 (start dummy-backend first)
npm test           # unit tests, once
npm run test:watch # unit tests, in watch mode
npm run e2e        # Playwright tests against dummy-backend and ng serve on port 4300
npm run lint
```

Before the first `npm run e2e`, install the browser with `npx playwright install chromium`.

## Testing approach

- `OrdersApi` is tested through `HttpClient`, asserting its requests with `HttpTestingController`.
- `OrderListStore` is tested against a stubbed `OrdersApi`, using Subjects to control when responses arrive.
- Components are tested with real collaborators and a stubbed `OrdersApi`. Material harnesses drive the UI: tables, selects, inputs, dialogs and snack bars. The order page is mounted through `RouterTestingHarness`, so the route param binding and the guard run as wired.
- In-progress states (loading, a guard waiting on its dialog) are asserted inside `manualChangeDetection`. Harnesses otherwise wait for the app to become stable, which it does not do while a resource or a navigation is pending.
- `app.spec.ts` runs the real app config, answering its requests with `HttpTestingController`, including a list → edit → save → list flow.
- Playwright covers the same user journeys in a real browser against dummy-backend, with its latency. It starts the backend if it is not running, and restores the backend's seed data before each test, so the tests run one at a time.
