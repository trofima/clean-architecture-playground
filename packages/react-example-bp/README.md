# react-example-bp

The same order management app as [react-example](../react-example), built the conventional React way without [core](../core) — using the modern React SPA stack.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | React 19 + React Compiler + Vite 8 + TypeScript |
| Styling & UI | Mantine (core, notifications) + Lucide icons |
| Routing | TanStack Router, file-based (`src/routes`, auto code splitting, `useBlocker` unsaved-changes guard, `useCanGoBack`) |
| Server state | TanStack Query (`queryOptions` / `infiniteQueryOptions`, `useMutation` with cache sync, `useMutationState` for pending removals) |
| Client UI state | Zustand (confirmation dialog) |
| Forms & validation | React Hook Form + `zodResolver` + Zod (`zod/mini`) |
| Data | `fetch` against [dummy-backend](../dummy-backend) proxied via `/api`, validated at runtime with Zod |
| Unit / Component tests | Vitest Browser Mode (Playwright Chromium) + `vitest-browser-react` + Mock Service Worker + V8 coverage |
| E2E tests | Playwright |
| Linting | ESLint flat config: typescript-eslint, React Hooks (with the React Compiler rules), React Refresh |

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
