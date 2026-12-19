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

[Vitest](https://vitest.dev): plain modules (`*.test.js`) run in Node, components and runes (`*.svelte.test.js`) in Chromium through Playwright.

[Playwright Test](https://playwright.dev): the navigator (`*.spec.js`) runs over SvelteKit's real router, in a small app of its own ([test/navigator-app](./test/navigator-app)) that its dev server starts.

Install Chromium for both once, with `npx playwright install chromium`.

```sh
npm test
```

### Lint

```sh
npm run lint
```
