# react-example-bp

The same order management app as [react-example](../react-example), built the conventional React way without [core](../core) — using the modern React SPA stack.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | React 19 + Vite 8 + TypeScript |
| Styling & UI | Tailwind CSS v4 + shadcn/ui (Radix UI primitives) + Lucide icons + Sonner |
| Routing | TanStack Router (lazy routes, `useBlocker` unsaved-changes guard) |
| Server state | TanStack Query (`useInfiniteQuery`, `useQuery`, `useMutation` with cache sync) |
| Client UI state | Zustand (confirmation dialog & pending removal tracking) |
| Forms & validation | React Hook Form + Zod (`zod/mini`) |
| Data | `fetch` against [dummy-backend](../dummy-backend) proxied via `/api`, validated at runtime with Zod |
| Unit / Component tests | Vitest Browser Mode (Playwright Chromium) + `vitest-browser-react` + V8 coverage |
| E2E tests | Playwright |

## Scripts

```bash
npm start          # Vite dev server (proxies /api to http://localhost:3001; start dummy-backend first)
npm test           # Vitest unit/component tests + TypeScript check
npm run test:watch    # Vitest in watch mode
npm run test:coverage # Vitest Browser Mode with V8 coverage report
npm run e2e        # Playwright tests against dummy-backend on port 4301
npm run build      # Type-check and build
npm run lint       # ESLint
```
