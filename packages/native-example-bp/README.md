# native-example-bp

Order management as a web component developer builds it, with no shared core. It has the same features as `native-example`.

## Stack

- **Lit 3 + TypeScript** with decorators, built by **Vite**
- **Web Awesome** components and theme
- **@lit/context** to give pages their services (API, navigation, notifier, order events)
- **zod** to check every server answer before the app uses it
- The platform's **Navigation API + URLPattern** for routing, with leave guards for unsaved changes
- **Vitest Browser Mode** (Playwright, Chromium) with **vitest-browser-lit**: components are tested in a real browser,
  with real Web Awesome components, through accessible locators

## Structure

```
src/
  api/          ShopApi (validating client), zod schemas, in-memory MockBackend with latency
  services/     Router (Navigation API), <app-notifier> (toasts, confirm dialog), OrderEvents
  order-list/   <order-list-page> + OrderListController (paging, infinite scroll, refresh, removal)
  order/        <order-page> + OrderController (loading, editing, validation, saving, closing)
  shared/       <app-page> frame, <visible-trigger>, formatters, styles
  app-root.ts   provides services, shows the routed page (the list stays mounted while an order is open)
test/           test setup, fakes (server, services, Navigation API)
```

Logic lives in Lit **reactive controllers**, which are bound to their element's lifecycle: a page's requests are aborted
when it disconnects. The elements render the controllers' state.

## Scripts

```sh
npm start              # dev server
npm run build          # typecheck + production build
npm test               # browser tests + typecheck
npm run test:watch
npm run test:coverage
npm run lint
```
