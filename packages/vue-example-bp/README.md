# vue-example-bp

The same order management app as [vue-example](../vue-example), built the conventional Vue 3 way without [core](../core) — using the modern Vue 3 SPA stack.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Vue 3.5 + Vite 8 + TypeScript (`vue-tsc`) |
| Styling & UI | Tailwind CSS v4 + shadcn-vue (Reka UI primitives) + Lucide icons + vue-sonner |
| Routing | Vue Router (lazy routes, `onBeforeRouteLeave` unsaved-changes guard) |
| Server state | TanStack Vue Query (`useInfiniteQuery`, `useQuery`, `useMutation` with cache sync) |
| Client UI state | Pinia (`useUiStore` for confirmation dialogs & pending removal tracking) + VueUse (`useTitle`) |
| Forms & validation | VeeValidate + Zod (`zod/mini`) |
| Data | `fetch` against [dummy-backend](../dummy-backend) proxied via `/api`, validated at runtime with Zod |
| Unit / Component tests | Vitest Browser Mode (Playwright Chromium) + `vitest-browser-vue` + V8 coverage |
| E2E tests | Playwright |

## Scripts

```bash
npm start          # Vite dev server (proxies /api to http://localhost:3001; start dummy-backend first)
npm test           # Vitest unit/component tests + vue-tsc type check
npm run test:watch    # Vitest in watch mode
npm run test:coverage # Vitest Browser Mode with V8 coverage report
npm run e2e        # Playwright tests against dummy-backend on port 4302
npm run build      # Type-check and build
npm run lint       # ESLint
```
