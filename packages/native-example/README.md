# native-example

Clean Architecture Playground integration for Native Web Components + Vite.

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

### Run Unit Tests

```sh
npm test
```

### Lint

```sh
npm run lint
```
