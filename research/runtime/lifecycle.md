# Q5. Do architectural abstractions introduce lifecycle-related memory leaks?

[Results](results/bench-lifecycle.md) · [Raw checkpoints](results/bench-lifecycle.json) · [Worker](scripts/lifecycle/worker.mjs)

This study exercises the production CA facades in Node. The minimal stores in the [store comparison](stores.md) omit parts of the production lifecycle, including cancellation and coordination between screens. They have no equivalent teardown workload.

## Reproduce

After installing dependencies with `npm ci` at the repository root, run from `research/runtime`

```sh
npm run bench:lifecycle
npm run report:lifecycle
```

The first command replaces the raw data and report. The second regenerates the report from saved data. Ten rounds run sequentially, with one fresh Node process per scenario per round. Each process runs 2,000 warm-up cycles before the baseline. Every 1,000 cycles the worker yields to the event loop before each of three forced collections and reads V8 heapUsed. Yielding lets the current JavaScript job release objects protected by WeakRef.

## Workloads

The worker shares a production EventEmitter across cycles and counts list subscriptions. The caller subscribes before rendering and explicitly unsubscribes before disposal. The in-memory stores reuse input fixtures. Lists have one row to isolate repeated replacement and cleanup.

| Scenario | One cycle | Targets sampled every 100th cycle |
| --- | --- | --- |
| Edit and dispose | Render an order, change its address ten times alternating empty and valid values, check that saving is enabled, then dispose | Facade, subscriber, edited order |
| Pending order load | Dispose during the first read, check cancellation and resolve the read successfully | Facade, subscriber, request signal |
| Pending save | Render, edit, start saving, dispose, then complete the save and check for one saved event and no navigation | Facade, subscriber, save payload |
| List and dispose | Render a list, present its row twice to verify cache reuse and dispose | Facade, subscriber, event listener, source row, cached item |
| Pending list load | Dispose during the page read, check cancellation and resolve the read successfully | Facade, subscriber, event listener, request signal |
| Open list refresh | Keep the same list subscribed, present the old row twice, refresh and check that the row was replaced | Previous source row and cached item |

The first five scenarios run for 10,000 measured cycles each. A single open list runs for 100,000 refreshes to distinguish early heap growth from a continuing trend. The [Angular example presenter](../../packages/angular-example/src/app/order-list/presenter.js) supplies the module-level WeakMap. The current row stays live through the last measurement.

## Interpretation

Each worker first checks that a listener held by the event bus survives forced collection and becomes collectible after removal. During measurement, a weak reference that still resolves at a checkpoint is checked again at later checkpoints. The report counts survivors separately from whole-heap changes. The worker also checks that the subscriber receives updates before teardown and receives none after unsubscribing.

Persistent survivors or continuing heap growth warrant investigation with heap snapshots and retaining paths. A stable heap and cleared probes support a narrower conclusion about these scenarios. Sampling can miss rare leaks. The study excludes browser components, network resources, requests that never settle and callers that omit cleanup.
