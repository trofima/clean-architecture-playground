# Runtime cost of Clean Architecture abstractions

[Results](results/bench-layers.md) · [Per-process measurements](results/bench-layers.json) · [Paths](scripts/paths.mjs)

The [store comparison](stores.md) measures the same user operations across six implementations. It compares CA minimal with the alternatives and includes the production facade as a reference. The [memory study](memory.md) measures retained heap, allocation pressure and list scaling. The [lifecycle study](lifecycle.md) checks whether disposed state and replaced rows become collectible.

How much time does this application spend routing an update through its layers when the business rules and required output stay fixed?

The direct path calls the same production functions in sequence with a local state variable. It delivers each result to the same kind of synchronous consumer. The difference estimates the cost of the wiring that the direct path bypasses. The baseline already includes the entity, immutable updates, validation and the required presentation work. The experiment cannot assign a cost to those design choices in isolation or generalize to every CA application.

## Reproduce

Install the repository workspaces with `npm ci` at the root. Use the Node version listed in the [report](results/bench-layers.md) for a close comparison. Then run

```sh
cd research/runtime
npm ci
npm test
npm run bench
```

The benchmark runs the checks again before timing. Allow roughly 14 minutes on an idle machine. It replaces the JSON after each complete round and generates Markdown once all ten finish. Use `npm run report` to regenerate the tables from the saved data.

CPU counters are sampled outside the timed operations. All ten rounds are included.

## Address edits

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

## Saved order in a list

Each list contains 10, 100, 1,000 or 10,000 orders for one user. Only the middle order changes, alternating between paid and unpaid. Both paths check availability, call `OrderList.updateOrder` and deliver `OrderListPresentation`. The direct path invokes those operations explicitly. The event path calls the production handler registered by `makeOrderListFacade`, including Atom updates, the view and a subscriber. Event-bus dispatch, the original save and the list UI presenter are outside the timer. The facade's public change guard for form edits does not participate in this event path.

The list sizes vary the amount of shared work. Neither path builds the initial list inside the timer. Both still scan and copy the list during the update. A large absolute time at 10,000 rows alone tells us little about the extra cost of the event path.

## Protocol

- Before timing, compare complete outputs across matching paths after eight updates and check synchronous delivery counts. Assert expected form decisions, list size and target statuses.
- Run ten rounds sequentially, with one new process per path in each round and a seeded shuffle of path order. Keep natural garbage collection. Set production mode, UTC and en_US.UTF-8.
- Construct fixtures, load data and subscribe before timing. Use Tinybench's synchronous performance timer. Every batch includes 32 updates, covering whole input cycles. Warm up for 1 second and measure for 3 seconds per path per round. Divide the batch mean by 32.
- In the same warmed process, time individual calls separately after a further 100 ms warm-up for a 300 ms sampling window. Tinybench can exceed these budgets to meet its minimum iteration counts. Compute p95 by nearest rank on sorted samples. Use Tinybench p50 and p99. Keep per-round summaries and counts in JSON.
- Treat rounds as replicates. For each pair, subtract the direct batch mean per operation from the corresponding CA mean within the same round. Report the mean difference and an approximate two-sided 95% Student t interval using nine degrees of freedom. Relative change divides that difference by the average baseline. Keep all rounds. Intervals are pointwise, with no adjustment for multiple comparisons.
- Timing includes the common input loop and consumer. Background load, timer resolution and V8 optimization can affect small differences. The measurements cover warm, synchronous state propagation in Node. They exclude startup, rendering, network, framework scheduling and browser paint.
