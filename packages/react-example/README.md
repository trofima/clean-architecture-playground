# React Example

Clean Architecture Playground integration for React 19 with Vite, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Router, and Vitest.

All business logic, state, and validation live in [`@clean-architecture-playground/core`](../core). This package provides the React view layer, presenters, TanStack Router navigator, Mantine notifier (notifications) and prompter (confirmation modal), and HTTP stores talking to [`dummy-backend`](../dummy-backend).

## Scripts

- `npm start` / `npm run dev` — Start the Vite dev server (proxies `/api` to `http://localhost:3001`; start `dummy-backend` first)
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview the production build
- `npm test` — Run Vitest unit/integration tests and TypeScript checks
- `npm run test:watch` — Run Vitest in watch mode
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Lint with ESLint
