# svelte-example-bp

The same order management app as [svelte-example](../svelte-example), built the conventional Svelte 5 + SvelteKit way, without [core](../core) or [domain](../domain). It is a single-page app over the [dummy backend](../dummy-backend).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Svelte 5 (runes) + SvelteKit 3 as an SPA (`adapter-static` fallback, `ssr = false`), TypeScript, `#lib` subpath imports |
| Styling & UI | Tailwind CSS v4 + [Flowbite Svelte](https://flowbite-svelte.com) + Flowbite Svelte Icons |
| Routing | SvelteKit's router: `/` lists the orders, `/orders/[id]` edits one, other URLs redirect to `/`. Typed routes through `resolve()`, `preloadCode` before navigating, `beforeNavigate` for the unsaved-changes guard |
| Data loading | The order page's universal `load` returns the order as a streamed promise, awaited in the page with `{#await}` |
| State | Rune classes in `.svelte.ts` modules (`OrderList`, `OrderForm`, `Toasts`, `Confirmation`), shared through `createContext` from the root layout. `SvelteSet` tracks the orders being removed |
| Validation | Zod: backend data is checked as it comes, and the edited fields are checked as they change |
| Unit & component tests | Vitest in two projects: `client` (`*.svelte.spec.ts`, Chromium through `@vitest/browser-playwright` + `vitest-browser-svelte`) and `server` (`*.spec.ts`, Node). The network is mocked with Mock Service Worker over an in-memory copy of the backend's API |
| E2E tests | Playwright, against the dev server and the real dummy backend |

## How it fits together

- [src/lib/api](./src/lib/api): the backend client. [request.ts](./src/lib/api/request.ts) turns failures into `ApiError`s (`unreachable`, `backend-failure`, or the backend's own `{message, code}`). [schemas.ts](./src/lib/api/schemas.ts) holds the record rules and their `invalid-record` errors.
- [src/lib/orders/order-list.svelte.ts](./src/lib/orders/order-list.svelte.ts): the order list. It lives as long as the app, so coming back from an order shows the list as it was left, with the saved statuses applied. It also handles infinite scroll paging, refresh (which drops any loading already under way) and removal (after a confirmation).
- [src/lib/orders/order-form.svelte.ts](./src/lib/orders/order-form.svelte.ts): edits one loaded order. It validates as you type, saves and then closes the order, and asks before discarding changes.
- [src/lib/orders/navigation.ts](./src/lib/orders/navigation.ts) and [leave-guard.ts](./src/lib/orders/leave-guard.ts): opening and closing an order. Closing goes back when the order was opened from the list, even after a reload, and replaces the order with the list otherwise. Leaving an order with changes asks first, whether through Back, the browser's back and forward buttons, or links. Leaving the app altogether is not guarded.

## Scripts

The dev server proxies `/api` to the dummy backend at `http://localhost:3001`, so start that first (`npm start` in its package).

```sh
npm start              # Vite dev server
npm test               # Vitest (client + server) and svelte-check
npm run test:unit      # Vitest in watch mode
npm run test:coverage  # Vitest with v8 coverage (fails below its thresholds)
npm run test:e2e       # Playwright: starts its own dummy backend (port 3005) and dev server (port 4305)
npm run build          # Static build in build/
npm run lint           # ESLint
```

To install Chromium for Vitest and Playwright, run `npx playwright install chromium` once.
