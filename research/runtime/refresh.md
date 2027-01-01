# Q3 supplementary analysis — How much work does a one-row update avoid?

[Results](results/bench-refresh.md) · [Raw rounds](results/bench-refresh.json) · [Worker](scripts/refresh/worker.mjs)

The [Q3 scaling analysis](README.md#q3-how-does-performance-scale-with-the-number-of-entities) varies list size. This experiment fixes the size at 1,000 orders. The [layer study](README.md#layer-benchmark-method) stops at the core list presentation. Here the subscriber also runs the [Angular example presenter](../../packages/angular-example/src/app/order-list/presenter.js), which formats dates, amounts and statuses and caches each result by row identity in a WeakMap.

## Reproduce

After installing dependencies at the root and in `research/runtime` with `npm ci`, run from `research/runtime`

```sh
npm run bench:refresh
npm run report:refresh
```

The benchmark writes the complete set of rounds and generates the report. The second command regenerates the report from saved measurements.

## Two comparisons

Start with 1,000 orders for one user. Alternate the middle order between paid and unpaid. All other fields stay constant. Render and present the initial list before timing.

| Workflow | Timed work | Presentations per operation |
| --- | --- | ---: |
| Full refresh | Await the production list facade's refresh with immediate in-memory order and user reads, record validation, user lookup and row reconstruction. | 2, first the loading state with existing rows and then the replacement rows |
| Saved event | Emit a saved order through the production EventEmitter and run the list facade's registered handler. The save itself is outside the measurement. | 1, with one replacement row |

The event is applicable when a successful save supplies the status change. A refresh also discovers additions, removals and unrelated edits. The difference between these timings includes those extra responsibilities and asynchronous scheduling.

To isolate the effect of row identity, the second comparison times just the same presenter and output assignment. Before each call, prepare fresh copies of every row and a shallow array copy with only the changed row replaced. Supply the first array for cold calls and the second for warm calls. Both cases prepare both arrays outside the timer. Cold and warm refer to cache hits on row objects. Both processes warm up the JavaScript engine. Allocation during preparation can still affect garbage collection inside a sample.

## Checks and timing

Each worker first runs four alternating changes. Assertions check delivery count, final loading state, row count, payment status and tone, unchanged formatted values and exact identity reuse for every source and presented row.

Ten rounds run sequentially in seeded random order, with a new Node process per path. Tinybench times individual operations after a one-second warm-up with a three-second measurement budget. Refresh uses the asynchronous timer. The other three paths run synchronously. Natural garbage collection stays enabled. The report averages per-process means and percentiles. It uses nearest rank for p95 and Tinybench for p50 and p99. Confidence intervals use the ten paired mean differences and a two-sided Student t critical value with nine degrees of freedom.

These measurements cover Node execution with the Angular presenter's JavaScript functions. They exclude real network delays, framework scheduling, DOM updates and paint. They do not compare architectures.
