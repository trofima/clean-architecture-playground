# native-example-bp

Order management as a web component developer builds it, with no shared core. It has the same features as `native-example`.

## Stack

- **Lit 3 + TypeScript** with decorators, built by **Vite**
- **Web Awesome** components and theme
- **@lit/context** to give pages their services (API, navigation, notifier, order events)
- **@lit/task** to load the order page's order: it reruns when the id changes, aborting the load in progress
- **zod** to check every server answer before the app uses it
- The platform's **Navigation API + URLPattern** for routing, with leave guards for unsaved changes
- **Vitest** runs API, schema, routing and formatting tests in Node. Component and scrolling tests use
  **Vitest Browser Mode** with **Playwright**, headless Chromium and **vitest-browser-lit**. They exercise
  real Web Awesome controls with a fake backend and in-memory navigation.

## Structure

```
src/
  api/          ShopApi (validating client), zod schemas, HttpBackend (fetch)
  services/     Router (Navigation API), <app-notifier> (toasts, confirm dialog), OrderEvents
  order-list/   <order-list-page> + OrderListController (paging, infinite scroll, refresh, removal)
  order/        <order-page> + OrderController (loading as a Task, editing, validation, saving, closing)
  shared/       <app-page> frame, onEndReached, formatters, styles
  app-root.ts   provides services, shows the routed page (the list stays mounted while an order is open)
test/           test setup, fakes (server, services, Navigation API)
```

Logic lives in Lit **reactive controllers**, which are bound to their element's lifecycle: a page's requests are aborted
when it disconnects. The elements render the controllers' state.

## Server

The orders come from [dummy-backend](../dummy-backend) over its REST API. Start it first with `npm start` in its package:
the Vite dev server proxies `/api` to it on `http://localhost:3001` (see [vite.config.ts](./vite.config.ts)).

## Scripts

```sh
npm start              # dev server (start dummy-backend first)
npm run build          # typecheck + production build
npx playwright install chromium  # once per Playwright version
npm test               # both test projects
npm run typecheck      # TypeScript check
LC_ALL=en_US.UTF-8 TZ=UTC npx vitest run --project node
npx vitest run --project browser
npm run test:watch
npm run test:coverage
npm run lint
```
