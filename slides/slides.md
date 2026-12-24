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
Change: we can't predict what will change, only that it will. So make the system ready for change by decoupling it from frameworks, servers and tools. Relentless refactoring.
Tests: substitute dependencies with simple mocks; check use case output, no rendering. Integration tests then test only integrations.
-->

---

# It's about abstraction organization

<div class="grid grid-cols-2 gap-6 items-center">
<div>

<img src="https://github.com/user-attachments/assets/6283c8dc-ded6-4350-ac3a-d6183b8f9d90" class="h-80 mx-auto" />

</div>
<div class="text-sm">

<v-clicks>

- **Entity:** critical business rules on critical business data
- **Use Case:** input, output, and the steps in between
- **Adapter:** adapts a "foreign" interface to the one use cases dictate
- **Controller:** parses input, decides how and when to call use cases
- **Presenter:** formats the presentation for the view
- **View:** the humble object; renders, doesn't process
- **Facade:** the boundary of a feature
- **App:** the composition root that makes facades
- **Dirty function:** the integration point with a framework

</v-clicks>

</div>
</div>

<!--
Not "hide everything behind abstractions". All dependencies point inwards, towards business logic, via dependency inversion.
-->

---

# State Entity: the client-side twist

**On the client, the state of what the user works with is an entity.**

<v-clicks>

- A server builds a response, sends it, and forgets it.
- A client keeps the state while the user works with it, and use cases constantly read and change it.
- So the rules about that state are business rules. They belong to the entity, not to a state manager or a component.
- The container is a detail: private to the feature, read-only for the outer world.

</v-clicks>

```js
const order = Atom.of(Order.make())
order.update(Order.updateField, {name, value}) // use cases change state only through entity rules
order.get(Order.canSave)
const presentation = order.view(OrderPresentation.fromOrder) // read-only for the outer world
```

---
zoom: 0.75
---

# Use Case, Facade & App

<div class="grid grid-cols-2 gap-6">
<div>

**Use Case:** application rules over the entity

```js {all|2|4|5|6|8|all}
export const makeSaveOrder = ({order, orderStore, orderEvents, ...}) => async () => {
  if (!order.get(Order.canSave)) throw new InputError(/* ... */)
  order.update(Order.setSaving)
  const orderRecord = order.get(Order.toOrderRecord)
  await orderStore.saveOrder(orderRecord) // inverted dependency
  orderEvents.emit('orderSaved', orderRecord) // business event
  // ...
}
```

**App:** the composition root (Main)

```js
export const makeOrderManagement = (dependencies) => {
  const orderEvents = new EventEmitter()
  return {
    makeOrder: () => makeOrderFacade({...dependencies, orderEvents}),
    makeOrderList: () => makeOrderListFacade({...dependencies, orderEvents}),
  }
}
```

</div>
<div>

**Facade:** the boundary of a feature

```js
export const makeOrderFacade = ({orderEvents, ...dependencies}) => {
  const order = Atom.of(Order.make())
  const lifetime = new AbortController()
  return makeDisposableFacade({
    presentation: order.view(OrderPresentation.fromOrder),
    render: makeRenderOrder({order, lifetime, ...}),
    changeField: makeChangeOrderField({order}),
    save: makeSaveOrder({order, orderEvents, ...}),
  }, () => lifetime.abort())
}
```

<v-clicks>

- One app per application, facades per screen
- `dispose()` when the screen goes away

</v-clicks>

</div>
</div>

---

# Practice

<v-clicks>

- **Are all abstractions mandatory?** No. Don't create them just to have them.
- **Where is the framework? The server?** Outside. Just adapters.
- **State management: Redux, RxJS, MobX?** None in particular. Anything observable to rerender the view.
- **Tests?** Start with them. Use cases and entities tested without rendering; few integration tests.
- **FP or OOP?** Doesn't matter. Abstraction organization matters.
- **How to start?** A user story → a use case, test first. It reveals the entities and dependencies.
- **Performance?** Make it work → make it right → make it fast.

</v-clicks>

<v-click>

<div class="text-2xl pt-6 text-center"><b>So start, at last, writing truly flexible, reusable and reliable code.</b></div>

</v-click>

---
zoom: 0.85
---

# The Playground

**One core, many frameworks, even platforms.**

<div class="grid grid-cols-2 gap-6">
<div>

<v-clicks>

- [core](https://github.com/trofima/clean-architecture-playground/tree/main/packages/core): use cases and entities for `order` and `order-list`
- Integrations: React, Angular, Vue, Svelte, native web, **React Native**
- Features are exposed as facades made by `makeOrderManagement`, the single entry of core
- Features don't know each other: they talk through an internal event bus
- All public types in one hand-written `index.d.ts`
- Inverted dependencies: each example implements core's stores, navigator, notifier and prompter

</v-clicks>

</div>
<div>

<v-click>

```js
const orderManagement = makeOrderManagement({orderStore, userStore, navigator, notifier})

const orderList = orderManagement.makeOrderList()
orderList.presentation.subscribe(render)
await orderList.render({pageSize: 10})
// ...
orderList.dispose()
```

</v-click>

<v-click>

<div class="pt-4 text-sm opacity-80">

Not "true" FP, not "true" OOP: understandable to everyone.
<br>If you don't like something, I don't care. Better ideas? Create a PR and prepare to fight.

</div>

</v-click>

</div>
</div>

---
zoom: 0.85
---

# Tests

<div class="grid grid-cols-2 gap-6">
<div>

<v-clicks>

- **The classic pyramid:** many unit, some integration, few e2e
- **Whole application logic** is tested with fast, simple unit tests
- **Use cases:** boundary to boundary through the facade, only external dependencies mocked
- **Entities:** pure rules, so stub the state directly
- **Integration tests:** only integrations (hooks, base classes, adapters)
- **Types:** `npm run test:types` type-checks a consumer against `index.d.ts`
- `mocha`/`chai` (if you prefer `jest`, you are my enemy)

</v-clicks>

</div>
<div>

<img src="https://github.com/user-attachments/assets/18c5a9ba-507f-4445-83b0-0fa4a57ca69a" class="h-24" />

<div class="text-sm pb-4">20k tests in 4 seconds. Try to beat it.</div>

```js
test('show saved values of listed order', async () => {
  const setup = await setupRenderedOrderList({orders: [listed]})
  await saveOrder(setup, listed, {paymentStatus: 'paid'})
  assert.deepInclude(setup.presentation.get().orders[0], {paymentStatus: 'paid'})
})
```

</div>
</div>

---

# Architecture

<v-switch>
<template #0>

<img src="https://github.com/user-attachments/assets/19be679a-7f7e-4a0e-adac-37baccb41f69" class="max-h-90 mx-auto" />

<div class="text-center pt-4">All arrows cross the App boundary <b>inwards</b>: everything depends on business logic.</div>

</template>
<template #1>

<img src="https://github.com/user-attachments/assets/428e5adf-1834-4d4d-8a75-65aad12332aa" class="max-h-90 mx-auto" />

<div class="text-center pt-4">How the app integrates with a framework.</div>

</template>
<template #2>

<img src="https://github.com/user-attachments/assets/bdbed887-b800-49b7-b45d-c035c8ce6530" class="max-h-90 mx-auto" />

<div class="text-center pt-4">How the abstractions interact. <code>[abstraction]?</code> can be omitted, e.g. a degenerate controller.</div>

</template>
</v-switch>

<!--
Dependency inversion makes any dependency replaceable with a test double, and use cases can be called straight from tests, no rendering, no simulated events. Even better: the whole app can be tested boundary to boundary.
"Framework controller" is the file binding view to data and handlers: a .jsx component, an Angular component. Here it's always [component-name]/index.[js|ts|jsx|vue].
-->

---

# User Stories

**A slice of an online store back office, as a showcase.**

<div class="grid grid-cols-2 gap-6">
<div>

### Order List

- ✔️ Render the first page and the total count, with loading indication
- ✔️ Open an order
- ✔️ Remove an order, confirmed, blocked while removing
- ✔️ Render the next page
- ✔️ Refresh

</div>
<div>

### Order Form

- ✔️ Render order details
- ✔️ Change payment status, fulfillment status, shipping address
- ✔️ Save, and the list shows the saved values
- ✔️ Close, confirmed

</div>
</div>

<div class="pt-8 text-center">

```sh
cd packages/react-example && npm i && npm start
```

</div>
