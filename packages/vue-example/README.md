# Vue Example

Clean Architecture Playground integration for Vue 3 with Vite, TypeScript, Tailwind CSS v4, PrimeVue, Vue Router, VueUse, and Vitest.

All business logic, state, and validation live in [`@clean-architecture-playground/core`](../core). This package provides the Vue 3 view layer, presenters, Vue Router navigator, PrimeVue notifier (toasts) and prompter (confirmation dialog), and HTTP stores talking to [`dummy-backend`](../dummy-backend).

## Scripts

- `npm start` / `npm run dev` — Start the Vite dev server (proxies `/api` to `http://localhost:3001`; start `dummy-backend` first)
- `npm run build` — Type-check (`vue-tsc`) and build for production
- `npm run preview` — Preview the production build
- `npm test` — Run Vitest unit/integration tests and TypeScript checks
- `npm run test:coverage` — Measure coverage of adapters, controllers, presenters, composables, routing and the confirmation host
- `npm run test:watch` — Run Vitest in watch mode
- `npm run typecheck` — Run `vue-tsc --noEmit`
- `npm run lint` — Lint with ESLint
