---
theme: default
title: Clean Architecture On Client Side
info: Based on "Clean Architecture" and "Functional Design" by Uncle Bob Martin
class: text-center
transition: slide-left
mdc: true
---

# Clean Architecture On Client Side

### (is actually possible)

<div class="pt-8 opacity-70">
Based on "Clean Architecture" and "Functional Design" by Uncle Bob Martin
</div>

<!--
The showcase: one core with use cases and entities, integrated into React, Angular, Vue, Svelte, native web and React Native.
-->

---

# Pain

<v-clicks>

- **Code reuse between projects or platforms.** We share functions, but not business logic, let alone application logic, because behavior is coupled to frameworks.
- **Hard to make changes and add features.** Requirements change, frameworks get outdated, server contracts move. The code rots.
- **Hard, fragile, flaky tests.** e2e tests are slow and flaky; in-memory rendering is slow, with complex setup and fakes.

</v-clicks>

<v-click>

<div class="text-3xl pt-8 text-center">Solution: <b>Clean Architecture</b></div>

</v-click>

<!--
Reuse: isolate entities, invert dependencies to frameworks and libs, implement use cases on top.
Change: we can't predict what will change, only that it will. So make the system ready for change by decoupling it from frameworks, servers and tools.
Tests: substitute dependencies with simple mocks; check use case output, no rendering. Integration tests then test only integrations.
-->

---
layout: center
---

# It's not "hide everything behind abstractions"

<img src="https://github.com/user-attachments/assets/6283c8dc-ded6-4350-ac3a-d6183b8f9d90" class="h-80 mx-auto" />

<div class="text-center pt-4">It's about <b>abstraction organization</b> principles.</div>

<!--
All dependencies point inwards, towards business logic. That's achieved with dependency inversion.
-->

---

# Entity

**Critical business rules operating on critical business data.**

```js {all|3|4-6|all}
// a namespace of functions over a plain `orderList` data structure
export const OrderList = {
  make: ({limit = 5} = {}) => ({loading: false, error: undefined, list: [], offset: 0, limit, total: 0}),
  getNextPageQuery: ({offset, limit}) => ({offset, limit}),
  getPage: ({offset, limit}) => Math.ceil(offset / limit),
  hasMore: ({list, total}) => list.length < total,
  // ...
}
```

<v-click>

Pure functions, plain data. Tested by stubbing the needed state, no execution order involved.

</v-click>

---

# Use Case

**The input from the user, the output to the user, and the steps in between.**

```js {all|3|5|6-7|8|all}
// a factory closing over dependencies: `orderList` is an atom, the stores are inverted dependencies
export const UpdateOrderList = ({orderList, orderStore, userStore, notifier}) => async ({refresh = false} = {}) => {
  const listBeforeLoading = orderList.update(OrderList.setLoading, true)
  try {
    const query = refresh ? OrderList.getRefreshQuery(listBeforeLoading) : OrderList.getNextPageQuery(listBeforeLoading)
    const page = OrderPage.make(await orderStore.listOrders(query))
    const users = UserRecord.makeList(await userStore.getUsers(OrderPage.getUniqueUserIds(page)))
    orderList.update(refresh ? OrderList.refresh : OrderList.appendPage, {page, users})
  } catch (error) {
    // ...
  }
}
```

<!--
Application-specific rules, as opposed to the critical business rules in entities.
-->

---

# Adapter · Controller · Presenter

<div class="grid grid-cols-3 gap-4">
<div>

**Adapter** inverts a dependency

```js
class HttpOrderStore {
  async listOrders({offset, limit}) {
    const response = await fetch(
      `/orders?offset=${offset}&limit=${limit}`)
    return response.json()
  }
}
```

</div>
<div>

**Controller** parses input, calls use cases

```js
const Controller = (order) => ({
  initialize: (id) => order.render(id),
  change: ({currentTarget: {name, value}}) =>
    order.changeField(name, value),
  save: order.save,
})
```

</div>
<div>

**Presenter** formats for the view

```js
const presentOrderList = (presentation) => ({
  ...presentation,
  list: presentation.orders.map(
    ({sum, ...rest}) => ({
      ...rest,
      sum: formatSum(sum),
    })),
})
```

</div>
</div>

<!--
Presenters stay per app: each app is a different product, so identical presenter code is accidental duplication.
The view is the humble object: it renders, it doesn't process.
-->

---

# Facade & App

<div class="grid grid-cols-2 gap-6">
<div>

**Facade:** the boundary of a feature

```js {all|2|4|6|7-8|9}
export const OrderListFacade = ({orderEvents, ...dependencies}) => {
  const orderList = Atom.of(OrderList.make())
  // ...
  const unsubscribe = orderEvents.on('orderSaved', UpdateOrderInList({orderList}))
  return makeDisposableFacade({
    presentation: orderList.view(OrderListPresentation.fromOrderList),
    render: RenderOrderList({orderList, updateOrderList}),
    removeOrder: RemoveOrderFromList({orderList, orderStore, notifier}),
  }, unsubscribe)
}
```

</div>
<div>

**App:** the composition root (Main)

```js {all|2|4-5}
export const OrderManagement = (dependencies) => {
  const orderEvents = new EventEmitter()
  return {
    makeOrder: () => OrderFacade({...dependencies, orderEvents}),
    makeOrderList: () => OrderListFacade({...dependencies, orderEvents}),
  }
}
```

<v-click>

- One app per application, facades per screen
- `dispose()` when the screen goes away

</v-click>

</div>
</div>

---

# What's different on the client

<v-clicks>

- **App state is an entity.** We keep what the user works with (the order being edited, the loaded page), and use cases need its current value.
- **Presentation is the response model.** Derived from the entity (`OrderListPresentation.fromOrderList`), read-only, and all the app ever sees.
- **Features talk through business events.** Saving an order emits `orderSaved`; the list reacts. Neither knows the other.
- **State management? Any.** You only need something observable to rerender the view.

</v-clicks>

<!--
On servers the presentation is built, sent and forgotten. On the client it lives on screen, but it's still derived from the entity, not the entity itself.
-->

---

# Tests

<v-clicks>

- **Use cases:** boundary to boundary, through the facade. Only external dependencies are mocked.
- **Entities:** pure rules, so stub the state and compare the whole result.
- **Types:** `index.d.ts` is type-checked against a consumer test in `npm test`.
- **Integration tests:** only for integrations (hooks, adapters), so there are few of them.
- **Speed:** 20k tests in 4 seconds.

</v-clicks>

```js
test('show saved values of listed order', async () => {
  const setup = await setupRenderedOrderList({orders: [listed]})
  await saveOrder(setup, listed, {paymentStatus: 'paid'})
  assert.deepInclude(setup.presentation.get().orders[0], {paymentStatus: 'paid'})
})
```

---

# Practice

<v-clicks>

- **Are all abstractions mandatory?** No. Don't create them just to have them.
- **Where is the framework?** Outside. It's a detail, behind adapters.
- **What about the server?** Just another adapter.
- **FP or OOP?** Doesn't matter. Abstraction organization matters.
- **How to start?** With a user story → a use case, test first. It reveals the entities and dependencies.
- **Performance?** Make it work → make it right → make it fast.

</v-clicks>

<v-click>

<div class="text-2xl pt-6 text-center"><b>So start, at last, writing truly flexible, reusable and reliable code.</b></div>

</v-click>
