# svelte-example

Clean Architecture Playground integration for Svelte 5 + SvelteKit, as a single-page app.

- Routing: SvelteKit's router (`/` lists the orders, `/orders/[id]` edits one, other URLs lead to the list).
- UI: [Flowbite Svelte](https://flowbite-svelte.com) in its default design, on Tailwind CSS v4, with icons from Flowbite Svelte Icons. The components come from npm, styled through [src/app.css](./src/app.css). Notifications are its toasts, confirmations its modal.
- Data: the [dummy backend](../dummy-backend), over `fetch`.

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

The orders come from the [dummy backend](../dummy-backend): start it first with `npm start` in its package. The Vite dev server proxies `/api` to it on `http://localhost:3001` (see [vite.config.js](./vite.config.js)).

```sh
npm start
```

### Compile and Minify for Production

```sh
npm run build
```

### Run Tests

Vitest runs the adapters in Node and the Svelte integration tests in jsdom. The navigator uses a simulated router and history.

```sh
npm test
```

### Lint

```sh
npm run lint
```
