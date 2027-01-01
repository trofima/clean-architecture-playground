# Q4. What is the memory cost of CA?

[Retained heap across stores](results/bench-retained.md) · [Allocation comparison](results/bench-allocations.md) · [Retained memory and CA layers](results/bench-memory.md) · [Raw data](results/bench-memory.json) · [Worker](scripts/memory/worker.mjs)

How much V8 heap stays live while a form or list is open? How much does each edit allocate? The baseline uses the same production entities and projections as CA. The direct path keeps the state and output without constructing a facade or reactive subscription.

## Reproduce

Install workspaces with `npm ci` at the repository root. From `research/runtime`, run

```sh
npm ci
npm run bench:memory
```

Use Node 26.12.1 for the recorded V8 allocation counter and GC behavior. The runner checks update equivalence, then starts one Node process with `--expose-gc` per case. Each of ten rounds shuffles 24 cases with a seeded generator. The report uses medians over all ten rounds. Use `npm run report:memory` to reprocess the saved data. Its final table reads the existing Q1 and Q2 timing files. It does not rerun them.

## Retained heap

The worker builds shared in-memory fixtures, preallocates an array of references and warms up to 250 instances. It clears the references, settles pending work and forces GC on successive event-loop turns. With the array still allocated, it records a baseline with `process.memoryUsage().heapUsed`. It fills the array in stages, collects three times across turns at each stage and records heap usage again. It checks the retained instances after the final reading, keeping them reachable throughout.

The estimate per instance is (post-GC heap − baseline heap) / live count. The report uses the largest population to reduce the impact of compilation, caches and sampling noise. The single-instance delta can be misleading. All checkpoints are available in JSON.

- **Forms** use 1, 100, 1,000 and 10,000 live instances. Cases include the entity, an unloaded facade, a rendered facade before subscription and active edited forms with one stored snapshot. Active CA forms retain the controller, facade and subscriber. Direct and CA snapshots are checked for deep equality before measurement. The native variants both call the same presenter.
- **Lists** use 10, 100, 1,000 and 10,000 rows for one user. Respectively 1,000, 1,000, 100 and 10 list instances are retained at the largest checkpoint. The worker samples one, half and all instances. The direct case keeps the entity and core presentation. The CA cases keep the loaded list facade, subscription and latest core or native output. The native list presenter formats every row. The event source is a stub with no external listener registry.

Source records, IDs, strings, dependencies and module initialization are shared outside the measured population. Distinct real-world payloads can add substantial memory. The study measures live V8 heap, excluding browser components, DOM, external buffers and total process memory. The native paths use the repository's native-example presenters. The results do not describe every framework adapter.

## Allocation pressure

The five form paths reuse [question one's edit loop](scripts/paths.mjs). Each process warms up with 20,000 edits, collects, then performs 100,000 edits without forcing GC. Each cycle includes a valid address, empty and whitespace-only addresses, and restoration of the original. The worker verifies delivery count and final value. It divides the change in V8's cumulative `total_allocated_bytes` by the operation count. The measure includes runtime and observation costs inside that window. It includes objects that GC reclaimed along the way.

A performance observer records GC events beginning within the measured loop. Reported GC time sums observed durations. The GC counts depend on the engine, machine and runtime settings. Live-instance measurements and allocation totals cannot establish whether disposed instances leak.

## Allocation comparison across stores

[Results](results/bench-allocations.md) · [Per-process data](results/bench-allocations.json)

Run `npm run bench:allocations` to collect the comparison, or `npm run report:allocations` to regenerate the tables. This is a separate ten-round study of the six [question 2 implementations](stores.md). It uses the same V8 counter and GC observer as the layer study. Each of the 36 combinations runs in a fresh process per round. Each process warms up before forced collection and checks the delivery count and final state after measurement.

| Operation | Warm-up | Measured per process |
| --- | ---: | ---: |
| Mixed field edit | 20,000 | 100,000 |
| 50 address inputs | 400 sequences | 2,000 sequences |
| 10 or 100 rows | 20,000 | 100,000 |
| 1,000 rows | 2,000 | 10,000 |
| 10,000 rows | 2,000 | 1,000 |

The mixed edit cycle includes status and address changes. The layer study uses only address changes, so its per-edit values answer a different question. The typing workload emits 100,000 snapshots during measurement. Larger list workloads use fewer updates to limit the number of array elements processed. Each implementation uses the same operation count within a workload.

The adapters use the libraries directly in Node. The comparison covers allocations during state changes. It excludes setup costs, live store footprint, application UI components and scheduling in mounted frameworks.

## Retained heap across stores

[Results](results/bench-retained.md) · [Raw data](results/bench-retained.json) · [Instance setup](scripts/memory/active.mjs) · [Measurement](scripts/memory/live-worker.mjs)

Run `npm run bench:retained` to collect the comparison, or `npm run report:retained` to rebuild the report. Ten seeded rounds each start 30 fresh processes, one per implementation and workload. Every worker runs in production mode with explicit GC enabled.

The comparison measures the marginal footprint of an independent active instance in a warmed application. The timing adapters create a fresh root for each process. For this population experiment, Pinia uses one root and unique store IDs. NgRx uses one injector, a shared store class and independently constructed SignalStore instances. Each Zustand instance keeps the full vanilla store API. CA minimal retains its [editing or list facade](scripts/stores/minimal.mjs) with the update handle and form controller where applicable. CA production retains the complete facade, plus the controller for forms or the registered save handler for lists. Plain JS keeps an update closure. Each instance has one live consumer and holds its most recent output. These adapters implement the measured workload. CA minimal is the primary comparison. The production reference includes additional actions such as saving and closing.

The worker prepares shared fixtures, the framework root and a preallocated array of references before the baseline. Up to 100 warm instances and one reference output stay live throughout. Each additional form receives one valid address change. Each additional list receives a payment status change on the middle row. The original source records and strings are shared, while every instance builds its own list and row objects. There is no UI presenter in this comparison.

Forms are sampled at 1, 100, 1,000 and 10,000 instances. For lists the worker samples one, half the maximum and the maximum. The maximum is 1,000 lists for 10 and 100 rows, 500 for 1,000 rows and 50 for 10,000 rows. At each checkpoint the worker forces GC three times across event-loop turns. It subtracts baseline heap usage and divides by the active count. The headline values use the largest population in each process.

Before measurement, each worker checks a complete snapshot against Plain JS. After the last reading, it restores every measured instance, verifies its state and checks for unexpected cross-instance notifications. The worker opens another instance and rechecks existing delivery counts. The benchmark does not measure teardown or leaks.

The earlier CA layer measurements used a different harness and loaded lists before editing. Compare implementations within this table. The timing and allocation studies answer separate questions.
