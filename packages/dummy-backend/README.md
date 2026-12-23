# Dummy backend

A small HTTP backend serving dummy orders and users, stored in JSON files. It is built by Clean Architecture, like [core](../core), and shares the enterprise entities (`OrderRecord`, `UserRecord`) with it through [domain](../domain).

```sh
npm start              # http://localhost:3001/api, answering after 600 ms
PORT=4000 LATENCY=0 npm start
npm run reset          # remove the working copy while the backend is stopped
```

## API

| Request | Answer |
|---|---|
| `GET /api/orders?offset=0&limit=10` | `200 {list, total}` |
| `GET /api/orders/:id` | `200` order |
| `PUT /api/orders/:id` with an order | `200` the saved order, with `updatedDate` set by the backend |
| `DELETE /api/orders/:id` | `204` |
| `GET /api/users?ids=1,2` | `200` the users found, unknown ids skipped |
| `GET /api/users/:id` | `200` user |

Errors answer `{message, code}`: `400` for requests that can't be read (`invalid-json`, `invalid-query-parameter`…) or break the rules (`invalid-order`, `invalid-page-query`…), `404` for unknown orders, users and routes, `500` for anything else.

## Layers

- [src](./src): the use cases, over the domain's records and the backend's dependencies (`orderStore`, `userStore`, `clock`, `presenter`). [app.js](./src/app.js) makes them. A use case doesn't return its result: it presents the outcome through the presenter (its output boundary), like `presentOrder(order)` or `presentOrderNotFound(id)`, with only the facts: how they read to clients is up to the presenter.
- [storage](./storage): the dependencies, over JSON files. The seed in [data](./data) is copied to `.data` on every start. Restarting discards changes to orders and users.
- [http](./http): the [presenter](./http/presenter.js) turns a presented outcome into a view model, a status and a body. The [Hono](https://hono.dev) app makes a presenter and a backend for each request, passes the use case what the request says, and answers with the view model.
- [main.js](./main.js): the composition root, wiring them together. It gives the HTTP app a way to make a backend over a request's presenter.
