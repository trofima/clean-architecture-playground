# Clean Architecture runtime research

## Q1. What is the runtime cost of Clean Architecture abstractions?

The [layer measurements](results/bench-layers.md) compare direct calls with the production Clean Architecture (CA) path while keeping business rules and output fixed. The [method](#layer-benchmark-method) describes which layers each path includes.

## Q2. How does CA compare with idiomatic state management solutions?

The [store comparison](results/bench-stores.md) measures the same updates in CA minimal, plain JavaScript, Zustand, Pinia and NgRx Signals. It includes the full production facade as a reference. The [implementation guide](stores.md) explains how the workloads match.

## Q3. How does performance scale with the number of entities?

The [scaling table](results/bench-memory.md#time-to-update-the-middle-order) brings together Q1 and Q2 timings for updating the middle order in lists of 10, 100, 1,000 and 10,000 orders. Each operation changes one order. The production CA path scans the list and copies the array, so its work grows with the list even when the other rows keep their identity.

### Supplementary analysis for Q3

The [cold versus warm presenter experiment](results/bench-refresh.md) holds the list at 1,000 orders and varies how many row objects are replaced. It measures the formatting work avoided when 999 rows keep their identity. The [method](refresh.md) separates presenter timing from the full refresh and saved-event workflows.

## Q4. What is the memory cost of CA?

The [memory study](memory.md) covers [layer costs and list size](results/bench-memory.md), [allocation during updates](results/bench-allocations.md) and [retained heap per active instance](results/bench-retained.md).

## Q5. Do architectural abstractions introduce lifecycle-related memory leaks?

The [lifecycle results](results/bench-lifecycle.md) track whether disposed facades, subscriptions and replaced rows become collectible. The [method](lifecycle.md) covers normal cleanup, pending reads and saves, and repeated refreshes of an open list.

## Q6. How does Clean Architecture affect browser startup, interaction responsiveness and rendering scalability?

The [browser results](results/bench-browser.md) compare five pairs of production web clients in Chromium at ×1 and ×4 CPU. The [method](browser.md) covers startup, pagination through 500 rows, opening an order and editing its shipping address. The [raw observations](results/bench-browser.json) include every measured pair.

## Layer benchmark method

[Results](results/bench-layers.md) · [Per-process measurements](results/bench-layers.json) · [Paths](scripts/paths.mjs)

How much time does this application spend routing an update through its layers when the business rules and required output stay fixed?

The direct path calls the same production functions in sequence with a local state variable. It delivers each result to the same kind of synchronous consumer. The difference estimates the cost of the wiring that the direct path bypasses. The baseline already includes the entity, immutable updates, validation and the required presentation work. The experiment cannot assign a cost to those design choices in isolation or generalize to every CA application.

### Reproduce

Install the repository workspaces with `npm ci` at the root. Use the Node version listed in the [report](results/bench-layers.md) for a close comparison. Then run

```sh
cd research/runtime
npm ci
npm test
npm run bench
```

The benchmark runs the checks again before timing. Allow roughly 14 minutes on an idle machine. It replaces the JSON after each complete round and generates Markdown once all ten finish. Use `npm run report` to regenerate the tables from the saved data.

CPU counters are sampled outside the timed operations. All ten rounds are included.

### Address edits

The input cycle repeats a different valid address, an empty string, whitespace and the original address. Each transition changes the stored value. Validation, change detection and save eligibility run against the preceding state. The same prebuilt event objects enter every form path. Each update delivers one result to a consumer that stores the last object and counts deliveries.

| Path | Work through the measured endpoint |
| --- | --- |
| entity | Call `Order.updateField` and deliver the entity state. |
| direct | Also compute `OrderPresentation.fromOrder` and deliver the presentation. |
| atom | Use `Atom.update` and project the state in its subscriber. |
| view | Move the projection into the production Atom view. |
| useCase | Invoke `makeChangeOrderField` with that Atom. |
| facade | Invoke the initialized production facade, including its disposal guard. |
| controller | Call the native controller with the input event. |
| directUI, controllerUI | Extend the respective paths with the same native `presentOrder`, including date and currency formatting. |

The primary form comparisons are direct versus controller and directUI versus controllerUI. The entity-only measurement has a different output. It provides context for the cost of computing a presentation. Comparisons between adjacent paths mix the effects of JavaScript call shapes, inlining and allocations. For example, the use case creates a new field payload while the direct update can reuse the event target.

### Saved order in a list

Each list contains 10, 100, 1,000 or 10,000 orders for one user. Only the middle order changes, alternating between paid and unpaid. Both paths check availability, call `OrderList.updateOrder` and deliver `OrderListPresentation`. The direct path invokes those operations explicitly. The event path calls the production handler registered by `makeOrderListFacade`, including Atom updates, the view and a subscriber. Event-bus dispatch, the original save and the list UI presenter are outside the timer. The facade's public change guard for form edits does not participate in this event path.

The list sizes vary the amount of shared work. Neither path builds the initial list inside the timer. Both still scan and copy the list during the update. A large absolute time at 10,000 rows alone tells us little about the extra cost of the event path.

### Protocol

- Before timing, compare complete outputs across matching paths after eight updates and check synchronous delivery counts. Assert expected form decisions, list size and target statuses.
- Run ten rounds sequentially, with one new process per path in each round and a seeded shuffle of path order. Keep natural garbage collection. Set production mode, UTC and en_US.UTF-8.
- Construct fixtures, load data and subscribe before timing. Use Tinybench's synchronous performance timer. Every batch includes 32 updates, covering whole input cycles. Warm up for 1 second and measure for 3 seconds per path per round. Divide the batch mean by 32.
- In the same warmed process, time individual calls separately after a further 100 ms warm-up for a 300 ms sampling window. Tinybench can exceed these budgets to meet its minimum iteration counts. Compute p95 by nearest rank on sorted samples. Use Tinybench p50 and p99. Keep per-round summaries and counts in JSON.
- Treat rounds as replicates. For each pair, subtract the direct batch mean per operation from the corresponding CA mean within the same round. Report the mean difference and an approximate two-sided 95% Student t interval using nine degrees of freedom. Relative change divides that difference by the average baseline. Keep all rounds. Intervals are pointwise, with no adjustment for multiple comparisons.
- Timing includes the common input loop and consumer. Background load, timer resolution and V8 optimization can affect small differences. The measurements cover warm, synchronous state propagation in Node. They exclude startup, rendering, network, framework scheduling and browser paint.
