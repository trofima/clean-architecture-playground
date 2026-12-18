# Clean Architecture On Client Side (is actually possible)

## Pain

### Code reusability between projects or platforms.
Often there is a lot of code to share between 
modules, projects (editor, viewer), or even platforms (web, mobile).
Usually it ends up as sharing some functions, but not business logic, let alone application logic.
That's because code describing behaviors is coupled to specific frameworks or libs.
<br>
**Solution: Clean Architecture**
<br>
Isolate your entities, invert dependencies to frameworks and libs.
Finally implement your use cases using the entities and inverted dependencies.

### Hard to make changes, add new features.
After some time code tends to start rotting, problems pile up making any changes hard or risky or both.
Eventually we can totally lose control of the system.
Among the reasons, devs usually list things like: 
* frequently changing product requirements, that were impossible to predict at the early stages
* an outdated framework, tool or whatever version
* a change in the server contract
* etc

**Solution: Clean Architecture**
<br>
Well, the only thing we can predict at the early stages of any project 
is that all those things will *definitely* happen sooner or later (rather sooner).
So code rotting is solved by not trying to predict everything.
Work with what you know now, do not think ahead too much.
Better focus on making the system agile - ready for changes from the very start.
How? By decoupling from frameworks, servers, tools etc.
Will you do everything right? Surely NO!
But when your system is ready for change it won't be a problem, because it's ready for **the** change! 
Agile methodology implies *relentless* refactor. If you are afraid to refactor, you did something wrong.

### Hard to test, fragile tests, flaky tests
The best tests are e2e, because they test how fully integrated system works. Sure!
At the same time these are the slowest and the flakiest tests. Very hard to write and maintain.
<br>
Another option is to fake some stuff, like the server, to render UI in memory and so to test.
Such tests are more like integration by complexity level.
While they are much faster than e2e, they are still slow, 
because in-memory rendering is a hard thing to do.
The setup of the tests is often very complex.
To check a certain aspect, you need to set up or mock tons of irrelevant stuff 
just for the thing to run.
Fake implementations grow complex by themselves and so may have bugs, that are very hard to find.
Changing some code may break dozens or even hundreds of seemingly irrelevant tests.
Sometimes you need to spend more time writing and fixing tests
than writing actual code that implements the desired change.
<br>
**Solution: Clean Architecture**
<br>
Decoupling your use cases allows you to substitute any dependency with a mock.
You do not need to render anything for checking the **behavior**. Checking use case's output is enough. 
And so your tests will be fast, the mocks will be simple (no fakes!!!)
and the test suites will be isolated themselves so no irrelevant tests failures.
You still need integration and e2e tests. 
But since all behaviors are already tested, integration tests will test only... integrations!
So you'll need not many of them and they will be much simpler.
Adding a couple of e2e tests for some happy and critical flows 
will be sufficient to sleep well after a Friday evening GA.

<br>


![image](https://github.com/user-attachments/assets/6283c8dc-ded6-4350-ac3a-d6183b8f9d90)

Many misunderstand Clean Architecture[^1] as a "hide everything behind abstraction" approach.
It's not about that at all. It's about **abstraction organization** principles.

### Entity
**Entity[^2] contains critical business rules operating on critical business data**.

```javascript
// here OrderList is just namespace of functions that operate on `orderList` data structure
export const OrderList = {
  make: ({limit = 5} = {}) => ({loading: false, error: undefined, list: [], offset: 0, limit, total: 0}),
  getNextPageQuery: ({offset, limit}) => ({offset, limit}),
  getPage: ({offset, limit}) => Math.ceil(offset / limit),
  hasMore: ({list, total}) => list.length < total,
  // ...
}
```
<br>

### State Entity (the client-side twist)
**On the client, the state of what the user works with is an entity**.
This is the most important difference from server-side Clean Architecture.
A server builds a response, sends it, and forgets it.
A client keeps the state for as long as the user works with it, and use cases constantly read and change it.
So the rules about that state (can it be saved, is it editable, is there more to load) are business rules
and belong to the entity, not to a state manager, a component or a server record.
The container holding the state is a detail: it stays private to the feature,
and the outer world gets only a read-only presentation derived from it.

```javascript
// the entity is the rules; the container only holds the data and notifies about changes
const order = Atom.of(Order.make())
order.update(Order.updateField, {name, value}) // use cases change state only through entity rules
order.get(Order.canSave)
const presentation = order.view(OrderPresentation.fromOrder) // read-only for the outer world
```
<br>

### Use Case
**Use Case[^3] specifies the input provided by the user, the output returned to the user, 
and the processing steps involved in producing that output**.
A use case describes application-specific rules as opposed to
the critical business rules within the Entities.

```javascript
// makeUpdateOrderList is a factory for `updateOrderList` use case. it's just closuring dependencies upon the use case creation
// `orderList` is an atom holding the entity; `orderStore` and `userStore` are inverted dependencies
export const makeUpdateOrderList = ({orderList, orderStore, userStore, notifier}) => async ({refresh = false} = {}) => {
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
<br>

### Adapters
**Adapter (Gateway) adapts some "foreign" interface to the one required by use cases**. 
This abstraction implements dependency inversion.

```javascript
// adaptation of the "foreign" server interface to the OrderStore interface the use cases dictate

export class HttpOrderStore {
  async listOrders({offset, limit}, {signal}) {
    const response = await fetch(`http://server.url/orders?offset=${offset}&limit=${limit}`, {signal})
    return await response.json()
  }

  async saveOrder(order) {
    //...
  }
}
```

### Controllers
**Controller receives and parses input data, invokes use cases**. 
It also controls how and when use cases are invoked 
(e.g., it implements retry rules for use cases that failed because of an offline error).

```javascript
  const Controller = ({system, reportError, renderOrder, changeOrderField, closeOrder, saveOrder}) => ({
    initialize: (orderId) => {
      try {
        await renderOrder(orderId)
      } catch (error) {
        if (error instanceof OfflineError) system.once('online', () => renderOrder(orderId))
        else reportError(error)
      }
    },
    change: ({currentTarget: {name, value}}) => changeOrderField(name, value),
    close: closeOrder,
    save: saveOrder,
  })
```

### Presenters
**Presenter's job is to accept data from the use case and format it** 
for presentation so that the View can simply display it on the screen.

```javascript
// note it's indifferent to the rendering framework. but it depends on view structure.
export const presentOrderList = (presentation) => {
  const firstLoading = !presentation.orders.length && presentation.loading
  return ({
    ...presentation,
    firstLoading,
    list: firstLoading
      ? Array(3).fill(undefined).map(makePlaceholderOrder)
      : presentation.orders.map(({createdDate, sum, ...rest}) => ({
        ...rest,
        createdDate: formatDate(createdDate),
        sum: formatSum(sum),
      })),
  })
}
```

### Views
**View** is the humble object that is hard to test. The code in this object is
kept as simple as possible. **It renders data on the screen but does not process
that data**.

```jsx
// react markup
export const OrderView = ({userInput, submitButtonLabel, controller}) => (
  <div class="order-list-page">
    <label>{userInput.label}:</label>
    <input value="{userInput.value}">
    <button onClick={controller.submit}>{submitButtonLabel}<button/>
  </div>
)
```

### Facade
**Facade is the boundary of a feature**. It's the only thing the outer world sees:
a read-only `presentation` to render and subscribe to, the use cases to call, and `dispose()`.
The entity, its atom and the wiring stay hidden behind it.

```javascript
export const makeOrderListFacade = ({orderStore, userStore, navigator, notifier, orderEvents}) => {
  const orderList = Atom.of(OrderList.make())
  const updateOrderList = makeUpdateOrderList({orderList, orderStore, userStore, notifier})
  const unsubscribeFromOrderSaved = orderEvents.on('orderSaved', makeUpdateOrderInList({orderList}))

  return makeDisposableFacade({
    presentation: orderList.view(OrderListPresentation.fromOrderList),
    render: makeRenderOrderList({orderList, updateOrderList}),
    update: updateOrderList,
    // ...
  }, () => unsubscribeFromOrderSaved())
}
```

### App (composition root)
**App is the Main component of the core**: the one place that knows all features.
It creates shared internal facilities (like the event bus) and makes facades on demand,
so a caller that needs one screen builds only that screen.

```javascript
export const makeOrderManagement = (dependencies) => {
  const orderEvents = new EventEmitter()
  return {
    makeOrder: () => makeOrderFacade({...dependencies, orderEvents}),
    makeOrderList: () => makeOrderListFacade({...dependencies, orderEvents}),
  }
}
```

### Dirty Class (Function)
**Dirty Class (Function) is an integration point**. 
This is the place where everything is initialized and connected.
It is "dirty" because it has a lot of dependencies and is almost impossible to test.

```javascript
  import ...

  // Dirty function for react hooks integration
  export const OrderList = () => {
    const {controller, viewModel} = useIntegration(makeOrderListIntegration)
    return viewModel && <OrderListView viewModel={viewModel} controller={controller} />
  }
  
  const makeOrderListIntegration = () => {
    const orderList = orderManagement.makeOrderList() // one makeOrderManagement per app
  
    return {
      presentation: orderList.presentation,
      present: presentOrderList,
      controller: Controller(orderList),
      dispose: orderList.dispose,
    }
  }
```

## Practice

_**Are all those abstractions mandatory? - No.**_
<br>For instance, entity data can be very simple and not require 
a separate set of functions to operate on it. 
The controller may also be degenerate - only accepting data 
and calling use cases with it without modification. 
Such abstractions are not needed. Do not create them just to have them.

_**Should the system consist only of those four layers? - No.**_
<br>There are very complex systems that will definitely require more layers. 
Some layers themselves may be split into layers. 
For instance, a complex use case can be split into smaller use cases and call them.

_**Where is a framework (React, Angular, Vue, etc.)? - It is outside.**_
<br>The framework-related code is hard to test, 
so you should not couple your business and application logic to it. 
Adapters implement integrations to the framework's subsystems like rendering, routing, etc. 
Depending on the framework, views contain markup and bind controllers to input events. 
This allows for relatively simple migration to newer breaking framework versions 
or even changing the framework altogether.

_**What about the server? - Just another adapter.**_
<br>The server is just a sort of data storage. So, dependency on it should be inverted like any other.

_**What about state management? Which to use: Redux, RxJS, MobX? - None.**_
<br>The state of your application consists of two parts: 
application-wide and specific to the current view.
Both of them are separate entities. 
It does not matter which interface you choose to interact with them. 
The application-wide state is nothing more than another data storage (like a server or database) 
and can be implemented with any convenient interface of your choice. 
The current view needs to be updated upon state changes, 
so it's reasonable to implement its state container as some variant of the Observer pattern.

_**What is the main difference of Clean Architecture on the client side? - App state is an entity!**_
<br>See [State Entity](#state-entity-the-client-side-twist). On servers, the response model is built, sent and forgotten.
On the client, the state lives on screen and use cases keep working with it, so it holds business rules and is an entity.
Server records are a separate thing. The presentation is still a response model: it's derived from the entity
and is all the app ever sees. Each app's presenter then turns it into its own view model.

_**How do features talk to each other? - Through business events.**_
<br>When an order is saved, the order list must show the saved values. 
Instead of the order feature knowing about the list, it emits `orderSaved`, and the list reacts. 
The event bus is internal to core and created by the app root, so features stay independent 
and adding another screen that cares about saved orders changes nothing in the save use case.

_**What about tests? - You should start with them.**_
<br>Entities, Use Cases, Controllers, and Presenters should be easy to test 
without needing to render anything or use any test kits. 
You should be able to substitute all dependencies with spies (mocks). 
If you can't, you are doing something wrong. 
If you need complex test kits, you are doing something wrong. 
Should you test entities separately and substitute them with spies while testing use cases? 
I prefer not to because testing use cases and entities together ensures better system integrity. 
However, entities may be very complex, leading to a very complex test setup for use cases. 
In such cases, it may be totally reasonable to spy on them and test them separately.

_**But what about integration tests? - It's a good idea to have them. Few of them.**_
<br>You should test complex integrations (dependency inversions, base classes, and hooks) 
using relevant test kits and renderers. 
But such tests should focus on testing **integration, not system behavior**. 
That's why you should not end up with many of them.

_**I prefer FP (OOP) - It doesn't matter. At all.**_
<br>Such an architecture can be implemented using any programming paradigm. 
**Careful abstraction organization matters**, not coding style.

_**How do you even start to develop like that? - Easy.**_
<br>You start with a user story. You transform it into the use case and implement it (I advise using TDD). 
Implementing the use case will reveal the needed dependencies and entities for you. 
You don't need any design, stabilized server API, and whatnot to begin with. 
The user story is enough. The rest should be inverted anyway, 
because it is the very point of dependency inversion - you dictate the contract, not them. 
After the server stabilizes its API, you write an adapter for it. 
After having the UI, you'll be able to format the presentation accordingly. 
Maybe some refactoring of the presentation entity will be required (it won't if the user story is well defined). 
But that's not a problem at all. 
An agile system is always ready for relentless refactoring and any changes because it's... **agile**.

_**Is this the only way? - No (Yes).**_
<br>**No**, because depending on the system, you may need a totally different architecture (for a game, for example). 
The presented approach works well for UI-heavy web and mobile apps written in JavaScript. 
<br>**Yes**, because in order to make the system flexible and code reusable, 
you need to identify relevant abstractions for your case 
and follow the same Clean Architecture principles to organize them well (SOLID, Dependency Rule, etc.).

_**What about performance? -  Make it work -> make it right -> make it fast.**_
<br>On the web, network requests take hundreds of milliseconds. 
This could be the end of the performance conversation. But since you insist... 
Yes, abstractions degrade performance, because any abstraction should be stored somewhere in memory, 
and then be found, and then be executed. But **this is true for any abstraction**, including the simplest function. 
Of course, you can write a single scroll of code 
that does everything in a fully procedural style with bitwise operations where possible. 
You'll win 1 or 10 or even 100ms of execution time. And you will be fired. For a good reason. 
Apply common sense - care for your references to clear them, 
do not create redundant abstractions just in case, cache things, optimize heavy calculations, etc.

**So start, at last, writing truly flexible, reusable and reliable code.**

[^1]: Based on "Clean Architecture" and "Functional Design" books by Uncle Bob Martin.

[^2]: An Entity is an object within our computer system that embodies a small set
of critical business rules operating on Critical Business Data. The Entity
object either contains the Critical Business Data or has very easy access to
that data. The interface of the Entity consists of the functions that implement
the Critical Business Rules that operate on that data ("Clean Architecture" Bob Martin).

[^3]: A Use Case is a description of the way that an automated
system is used. It specifies the input to be provided by the user, the output to
be returned to the user, and the processing steps involved in producing that
output. A use case describes application-specific business rules as opposed to
the Critical Business Rules within the Entities.
