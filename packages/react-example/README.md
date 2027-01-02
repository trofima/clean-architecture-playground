# React Example

Clean Architecture Playground integration for React 19 with Vite, TypeScript, Mantine, TanStack Router, and Vitest.

All business logic, state, and validation live in [`@clean-architecture-playground/core`](../core). This package provides the React view layer, presenters, TanStack Router navigator, Mantine notifier (notifications) and prompter (confirmation modal), and HTTP stores talking to [`dummy-backend`](../dummy-backend).

## TanStack Query behind the stores

This example shows how a popular data-fetching library plugs into the core without the core knowing about it. Core depends only on its `OrderStore` and `UserStore` interfaces; the HTTP stores in [`src/dependencies`](src/dependencies) implement them on top of `QueryClient` from `@tanstack/query-core`. Only the framework-agnostic core of TanStack Query is used, with no React hooks: the query cache is an implementation detail of the stores, and core stays the single owner of the presentation state.

What the stores get from it:

- **Caching** — an order or a user already fetched is served from the cache (`getOrder`, `getUser`). Users that come with a list page are cached one by one, so opening an order from the list needs no user request.
- **Retries** — reads are retried twice when the backend is unreachable; the backend's own errors (not found, validation) are not retried.
- **Cache updates on writes** — a saved order replaces the cached one, a removed one is dropped.

List pages and user batches (`listOrders`, `getUsers`) are never served from the cache: core requests them to load or refresh the list, so they must be fresh. Cancellation stays core's: the request is sent with core's `AbortSignal`, so when core aborts, the query fails with core's reason and data core gave up on never gets into the cache. The `QueryClient` is created in the composition root, [`src/main.tsx`](src/main.tsx), and given to both stores.

## Rendering by section

The [order presenter](src/order/presenter.ts) groups the view model by section of the screen: heading, statuses, address and inspector. [`useIntegrationStore`](src/common/integration.ts) keeps the presented view model, and the [order screen](src/order/index.tsx) connects the parts that change during editing (Save button, statuses and address) to it one by one with `useViewModel`. The [order view](src/order/view.tsx) has no hooks and only draws its props. Parts that did not change keep their identity (`replaceEqualDeep` from `@tanstack/query-core`), so typing an address renders only the address field. The presenter stays a pure function and knows nothing about rendering. Pages that render as a whole, such as the order list, use `useIntegration`.

## Testing

Controller and presenter tests exercise event handling and presentation without mounting application views. React Testing Library and jsdom cover hook lifecycles, navigation guards and UI adapters. The HTTP store tests use a mocked transport.

## Scripts

- `npm start` / `npm run dev` — Start the Vite dev server (proxies `/api` to `http://localhost:3001`; start `dummy-backend` first)
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview the production build
- `npm test` — Run Vitest unit/integration tests
- `npm run test:watch` — Run Vitest in watch mode
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Lint with ESLint
