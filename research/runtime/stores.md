# How do order updates compare across state management implementations?

[Report](results/bench-stores.md) · [Per-process results](results/bench-stores.json) · [Contract checks](scripts/stores/check.mjs)

The saved report covers only the latest collection run. The full suite also supports form measurements. Each action must deliver a complete snapshot to one synchronous consumer before returning. The timer includes form validation, derived values and notification. List updates begin with an already validated saved order. It excludes data loading, formatting for display, mounting, browser scheduling and painting.

## Implementations

| Implementation | State changes and delivery |
| --- | --- |
| [Plain JS](scripts/stores/plain.mjs) | Local state, direct calculation and callback |
| [CA](scripts/stores/ca.mjs) | Production controller and facade for form edits, registered saved-order handler for list updates, Atom view subscription |
| [Zustand](scripts/stores/zustand.mjs) | Vanilla store actions, functional set and a subscription with a selector |
| [Pinia](scripts/stores/pinia.mjs) | Setup store, actions replacing shallow refs, computed snapshot and synchronous Vue watch |
| [NgRx Signals](scripts/stores/ngrx.mjs) | SignalStore in an Angular environment injector, patchState, computed snapshot and synchronous watchState |

The three store adapters are headless implementations created for this comparison. The repository's React, Vue and Angular example forms use React Hook Form, VeeValidate and Angular Signal Forms respectively. No timings here represent those mounted applications.

The four alternatives share [standalone rules](scripts/stores/selectors.mjs) with no CA imports. The input and output contracts are common. The form selector compares the three editable fields against the original and validates them directly. CA validates the updated field through its domain model and checks changes against the order snapshot. The alternatives implement only the states under test. Other states such as loading, saving, failures and disposal are outside this comparison.

## Workloads

- **Mixed edit** reports time per event over a repeating eight-event sequence. It changes the address to a valid value, empty string, whitespace and the original address, then changes and restores the payment and fulfillment statuses.
- **Typing** reports time per sequence of 50 growing address prefixes, including 50 deliveries. Each sequence restarts with a one-character address. There is no simulated delay between keystrokes.
- **Status update** alternates the middle order between paid and unpaid in a complete page of 10, 100, 1,000 or 10,000 unique orders. Each update preserves unchanged rows and delivers the new list plus page metadata. All paths use `map` to replace every matching row, as in the BP examples. The alternatives check the first matching row for availability. CA checks availability in both the use case and the entity. No implementation revalidates the saved statuses or checks for changed values before mapping.

The checks compare complete outputs across implementations for two mixed cycles, two typing sequences and four updates per list size. They verify synchronous delivery counts after each timed unit, previous snapshots, expected business decisions and unchanged row identity.

A separate untimed check saves two statuses for an ID appearing twice, with an unrelated row between the matches. All five implementations must update both occurrences, preserve the unrelated row by reference and leave prior snapshots intact. This check covers state updates only. It does not test duplicate keys in a UI.

## Reproduce

Install root workspaces using the repository lockfile. The store libraries come from these workspaces. Run the following in this directory.

```sh
npm ci
npm test
node scripts/bench-layers.mjs --stores --collections
npm run report:stores
```

Allow about 15 minutes for the collection run. The [timing protocol](README.md#protocol) applies with each alternative as the baseline for its paired CA comparison. The runner shuffles all 30 paths and executes the 20 list paths in their seeded relative order, each in a fresh process. To replace the report with a full run including form edits, use `npm run bench:stores`. CPU counters include background activity. All ten rounds are retained.

A synchronous observer forces each update to become visible. Frameworks may batch normal UI work differently. The results compare these implementations under that delivery requirement. They cannot establish a general ranking of libraries or attribute all differences to architectural layers.
