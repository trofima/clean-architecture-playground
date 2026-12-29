# Clean Architecture Playground

[Research reports on testing and architecture](research/README.md)

An opinionated example of how you can apply SOLID principles and CA to UI web development. Based on Uncle Bob Martin's Clean Architecture and Functional Design books.
You will see **UseCases**, **Entities**, **Presenters**, **Controllers**, inverted dependencies etc.
<br>
And **TESTS** of course - simple, fast Developer tests (as Kent Beck commanded).
<br>
(experiment: I copy-pasted tests just to have plenty of them and ran them. Result: 20k tests passed in 4s. Try to beat it)
<br>
<img width="172" alt="image" src="https://github.com/user-attachments/assets/18c5a9ba-507f-4445-83b0-0fa4a57ca69a" />
<br>
Used `mocha/chai` for testing (if you prefer `jest`, you are my enemy).
<br>
<br>
The examples are not intended to be "true" FP, since true FP is readable only to chosen ones.
<br>
The examples are not intended to be "true" OOP. Because... because!
<br>
The intent is to make it understandable to everyone.

>[!CAUTION]
>**VERY DRAMATICALLY SUPER IMPORTANT NOTE:**
><br>
><span style="color:red">If you don't like something - I don't care...</span>
><br>
>If you have better ideas (unlikely :), create a PR and prepare to fight.

<br>

The project contains the [core](./packages/core) module and its integrations with different UI frameworks, like [react](./packages/react-example), [angular](./packages/angular-example), [vue](./packages/vue-example) etc. There is also a pure [native](./packages/native-example) example.
<br><b>It showcases how you can split business logic not only from view, but also from framework(!) and even platform</b> (yes there is [react-native](./packages/react-native-example) integration).

* Usecases and Entities can be found in [core (order, order-list)](./packages/core/src).
* Enterprise entities, the business rules every application must agree on (`OrderRecord`, `UserRecord`), live in [domain](./packages/domain/src). Core builds its application entities on them, and core's store contracts are expressed in them.
* Each feature is exposed through a facade: a read-only `presentation` plus its use cases. Facades are made by the app root [`makeOrderManagement`](./packages/core/src/app.js), the single entry point of core. Call `dispose()` on a facade when its screen goes away.
* Features don't know each other. When an order is saved, the order feature emits `orderSaved` on an internal event bus, and the order list updates its row. The app root creates the bus and wires it.
* All public types of core live in one hand-written [index.d.ts](./packages/core/index.d.ts); it re-exports the records from [domain](./packages/domain/index.d.ts).
* Inverted dependency examples (stores, navigator, notifier, prompter) are in [svelte-example dependencies](./packages/svelte-example/src/lib/dependencies); every example has its own.
* A more complex presenter example is [here](./packages/react-example/src/order/presenter.ts).
* Since the system is very simple, controllers are quite degenerate and so not extracted, but there is some examples like [here](./packages/svelte-example/src/lib/order-list/controller.js).
* Usecases and entities are written in procedural style: plain data plus namespaces of functions (`OrderList.appendPage(orderList, ...)`). Style doesn't really matter.

<br>

<img width="180" alt="image" align="right" src="https://github.com/user-attachments/assets/b82b3ec7-b576-4dc9-9f3e-849614a85bfb" />

**Testing the Clean Architecture examples**

Unit tests cover the domain and core. Integration tests exercise framework boundaries such as
[hooks](./packages/react-example/src/common/integration.test.tsx) and
[navigation adapters](./packages/svelte-example/src/lib/dependencies/navigator.test.js)
using framework test tools, jsdom or mocks. See the [order list use case tests](./packages/core/src/order-list/use-cases/update-order-list.test.js) for an example.

Use case tests go boundary to boundary: through the facade, with only external dependencies mocked. Entities are pure rules, so their tests stub the needed state directly.
<br>
`npm test` runs the workspace test suites. Run `npm run test:types` in core or domain to check the public declarations against the package’s TypeScript consumer tests. See [core’s consumer test](./packages/core/index.types.test.ts).

<br>

>[!NOTE]
>For holding state the [Atom](https://github.com/trofima/borshch/blob/main/packages/utilities/src/atom.js) is used.
><br>
>It really doesn't matter what you are using under the hood.
><br>
>You just need some utility to rerender the view when a UseCase changes the presentation.
><br>
>Core keeps its state in private atoms and exposes only a read-only view of them (`atom.view(map)`), so the app can read and subscribe, but never update.
><br>
>It can be an existing tool, or you can implement your own, the bestest and perfectest one.

>[!NOTE]
> UI is primitive, because I'm not going to waste time on styles; only structure and use cases matter.
><br>
> But you are welcome to PR better styles.

<br>

To run an example locally, clone the repo, then navigate to the example you are interested in (i.e. `packages/react-example`). Then:

```
npm i
```
```
npm start
```
See the instructions in the terminal.

<br>

### Rough UML diagram of the project architecture:
<img width="1123" height="435" alt="image" src="https://github.com/user-attachments/assets/19be679a-7f7e-4a0e-adac-37baccb41f69" />
Note that all arrows cross the App boundary **inwards**. This means <ins>everything is dependent on business logic</ins>.
<br>
This is achieved by [Dependency Inversion](https://en.wikipedia.org/wiki/Dependency_inversion_principle).
This allows easy testing, since any inverted dependency can be substituted by a test double.
Also there is no need to render markup and simulate events for executing a UseCase. It can be simply called from the test suite.
But even better: the whole app can be tested boundary to boundary.

<br>Here is the UML of how the app integrates to a framework.
<img width="859" height="565" alt="image" src="https://github.com/user-attachments/assets/428e5adf-1834-4d4d-8a75-65aad12332aa" />
<br>

### Workflow diagram of the abstraction interactions:
<img width="1354" height="624" alt="image" src="https://github.com/user-attachments/assets/bdbed887-b800-49b7-b45d-c035c8ce6530" />

* **[abstractionName]?** means abstraction can be omitted for some reason.
e.g. a controller can be so simple and degenerate that it would be unreasonable to abstract it from a framework.
* **"framework controller"** means a file where you usually bind view to the data and handlers.
e.g. a `.jsx` file where you write a functional component for React or `[name].component.ts` file for Angular.
In this project for consistency between frameworks those files are placed to the `[component-name]` folder and called `index.[js|ts|jsx|vue]`

## User Stories
In this example I implement part of a back office for an online store. 
I do not intend to cover all edge cases and implement a fully functional online store admin app. 
<ins>I intend to implement a practical example of several parts, just as a showcase</ins>. 
The following user stories will give you an idea of what is covered.

### Order List
#### Render Order List :heavy_check_mark:
User should see a list of orders (the first page) and the total order count.
<br>Each order should contain id, created date, customer name, sum, payment status, fulfillment status.
<br>While loading the orders, user should see some indication of that.

#### Open an Order :heavy_check_mark:
User should be able to open the order to see its details.

#### Remove an Order :heavy_check_mark:
User should be able to remove an order from the list.
<br>Removal should be confirmed by user.
<br>While removing, user should not be able to interact with the order.

#### Render Next Page of Order List :heavy_check_mark:
User should be able to load the next batch of orders
<br>(It might be infinite scroll or pagination, doesn't really matter)

#### Refresh Order List :heavy_check_mark:
User should be able to refresh the order list to see current order data.

### Order Form
#### Render Order Details ✔️
User should see all order details.

#### Change Order Field ✔️
User should be able to change the allowed fields.
<br>For now those are: payment status, fulfillment status, shipping address.

#### Save Order ✔️
User should be able to save a changed order.
<br>After saving, the order list shows the saved values.

#### Close Order ✔️
User should be able to close the order.
<br>Closing should be confirmed by user.
