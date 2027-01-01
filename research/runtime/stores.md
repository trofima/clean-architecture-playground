# How do order updates compare across state management implementations?

[Report](results/bench-stores.md) · [Per-process results](results/bench-stores.json) · [Contract checks](scripts/stores/check.mjs)

The primary comparison covers the same editing and list operations in CA minimal, Plain JS, Zustand, Pinia and NgRx Signals. CA production provides a separate reference for the full feature. Each action must deliver a complete snapshot to one synchronous consumer before returning. The timer includes form validation, derived values and notification. List updates begin with an already validated saved order. It excludes data loading, formatting for display, mounting, browser scheduling and painting.

## Implementations

| Implementation | State changes and delivery |
| --- | --- |
| [Plain JS](scripts/stores/plain.mjs) | Local state, direct calculation and callback |
| [CA minimal](scripts/stores/minimal.mjs) | Production entities, use cases, Atom views and projections with an editing-only controller and small facades |
| [CA production](scripts/stores/ca.mjs) | Production controller and facade for form edits, registered saved-order handler for list updates, Atom view subscription |
| [Zustand](scripts/stores/zustand.mjs) | Vanilla store actions, functional set and a subscription with a selector |
| [Pinia](scripts/stores/pinia.mjs) | Setup store, actions replacing shallow refs, computed snapshot and synchronous Vue watch |
| [NgRx Signals](scripts/stores/ngrx.mjs) | SignalStore in an Angular environment injector, patchState, computed snapshot and synchronous watchState |

### Matching feature scope

[CA minimal](scripts/stores/minimal.mjs) starts with trusted fixtures. It uses the production state transitions to populate an initially empty Atom before subscribing. The form facade exposes the presentation and change-field use case. Its controller extracts the name and value from each event. The list facade exposes the presentation and saved-order handler. Both paths reuse the same production checks and projections as CA production. Neither needs backend requests, navigation, saving, confirmation dialogs or cancellation.

The same minimal factories serve all three studies. [Latency](results/bench-stores.md) and [allocation](results/bench-allocations.md) measure operations after initialization. [Retained heap](results/bench-retained.md) keeps the entire active instance reachable. CA production includes lifecycle guards, loading and the rest of the full facade. The difference between the CA versions includes differences in initialization and object lifetimes. It cannot be attributed to one function.

The three store adapters are headless implementations created for this comparison. The repository's React, Vue and Angular example forms use React Hook Form, VeeValidate and Angular Signal Forms respectively. No timings here represent those mounted applications.

The four alternatives share [standalone rules](scripts/stores/selectors.mjs) with no CA imports. The input and output contracts are common. The form selector compares the three editable fields against the original and validates them directly. CA validates the updated field through its domain model and checks changes against the order snapshot. The alternatives implement only the states under test. Other states such as loading, saving, failures and disposal are outside this comparison.

## Workloads

- **Mixed edit** reports time per event over a repeating eight-event sequence. It changes the address to a valid value, empty string, whitespace and the original address, then changes and restores the payment and fulfillment statuses.
- **Typing** reports time per sequence of 50 growing address prefixes, including 50 deliveries. Each sequence restarts with a one-character address. There is no simulated delay between keystrokes.
- **Status update** alternates the middle order between paid and unpaid in a complete page of 10, 100, 1,000 or 10,000 unique orders. Each update preserves unchanged rows and delivers the new list plus page metadata. All paths use `map` to replace every matching row, as in the BP examples. The alternatives check the first matching row for availability. CA checks availability in both the use case and the entity. No implementation revalidates the saved statuses or checks for changed values before mapping.

The checks compare complete outputs across implementations for two mixed cycles, two typing sequences and four updates per list size. They verify synchronous delivery counts after each timed unit, previous snapshots, expected business decisions and unchanged row identity.

A separate untimed check saves two statuses for an ID appearing twice, with an unrelated row between the matches. All six implementations must update both occurrences, preserve the unrelated row by reference and leave prior snapshots intact. This check covers state updates only. It does not test duplicate keys in a UI.

## Reproduce

Install root workspaces using the repository lockfile. The store libraries come from these workspaces. Run the following in this directory.

```sh
npm ci
npm test
npm run bench:stores
```

Allow about 28 minutes for the full run. Each of ten rounds shuffles 36 paths and runs each path in a fresh process. The [timing protocol](README.md#protocol) uses each alternative as the baseline for its paired comparison with CA minimal. The production reference uses CA minimal as the baseline. CPU counters include background activity. All ten rounds are retained.

To replace the report with only the 24 collection paths per round, run `node scripts/bench-layers.mjs --stores --collections` then `npm run report:stores`.

A synchronous observer forces each update to become visible. Frameworks may batch normal UI work differently. The results compare these implementations under that delivery requirement. They cannot establish a general ranking of libraries or attribute all differences to architectural layers.
