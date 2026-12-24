# vue-example-bp

The same order management app as [vue-example](../vue-example), built the conventional Vue 3 way without [core](../core) — using the modern Vue 3 SPA stack.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Vue 3.5 + Vite 8 + TypeScript (`vue-tsc`) |
| Styling & UI | PrimeVue with Aura, CSS, Lucide icons and ToastService |
| Routing | Vue Router (lazy routes, `onBeforeRouteLeave` unsaved-changes guard) |
| Server state | TanStack Vue Query (`useInfiniteQuery`, `useQuery`, `useMutation` with cache sync) |
| Client UI state | Pinia (`useUiStore` for confirmation dialogs & pending removal tracking) + VueUse (`useTitle`) |
| Forms & validation | VeeValidate + Zod (`zod/mini`) |
| Data | `fetch` against [dummy-backend](../dummy-backend) proxied via `/api`, validated at runtime with Zod |
| Unit / Component tests | Vitest in Node for API, schema, formatting and Pinia tests. Vitest Browser Mode with `vitest-browser-vue` (Vue Test Utils) and Chromium for component tests. |

## Scripts

```bash
npm start          # Vite dev server (proxies /api to http://localhost:3001; start dummy-backend first)
npm test           # Vitest unit/component tests
npm run typecheck      # Vue type check
npm run test:watch    # Vitest in watch mode
npm run test:coverage # Both Vitest projects with V8 coverage
npm run build      # Type-check and build
npm run lint       # ESLint
```
