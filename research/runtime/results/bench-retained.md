# Retained heap per active instance

Each cell estimates the additional JavaScript heap in KiB for one independently editable form or one whole list after a change. Values are medians of ten post-GC population measurements. Shared application setup and fixtures are excluded.

| Active instance | Plain JS | CA minimal | Zustand | Pinia | NgRx Signals | CA production |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Edited form | 0.54 | 2.93 | 1.27 | 5.45 | 2.08 | 5.58 |
| 10 rows | 1.49 | 3.74 | 2.39 | 6.64 | 3.21 | 5.93 |
| 100 rows | 10.63 | 12.85 | 12.23 | 15.78 | 12.33 | 15.11 |
| 1,000 rows | 102.10 | 104.42 | 110.73 | 107.49 | 103.91 | 106.69 |
| 10,000 rows | 1016.50 | 1018.72 | 1095.42 | 1022.03 | 1018.21 | 1020.98 |

## Production reference

Use CA minimal for comparisons with the other stores. The last column below estimates the additional KiB per instance for the production configuration, using differences of medians.

| Active instance | Minimal KiB | Production KiB | Extra KiB |
| --- | ---: | ---: | ---: |
| Edited form | 2.93 | 5.58 | 2.64 |
| 10 rows | 3.74 | 5.93 | 2.20 |
| 100 rows | 12.85 | 15.11 | 2.26 |
| 1,000 rows | 104.42 | 106.69 | 2.28 |
| 10,000 rows | 1018.72 | 1020.98 | 2.26 |

## What stays live

Each instance keeps its update handle, current state, one synchronous consumer and latest core snapshot. CA minimal retains the selected use case, Atom, view and a small facade. CA production keeps the full facade. The difference includes controller, initialization and lifetime management costs. Pinia instances share an application root. NgRx instances share an Angular injector and a SignalStore definition.

The Zustand adapter initializes the store with all rows. Its getInitialState() still exposes the original array after replacement. The 10,000-row check found 9,999 row objects shared between the original and current arrays. Keeping both arrays is consistent with the larger retained footprint in this configuration.

## Variation across processes

| Active instance · path | Live count | Median bytes | Min bytes | Max bytes |
| --- | ---: | ---: | ---: | ---: |
| Edited form · Plain JS | 10000 | 550 | 550 | 550 |
| Edited form · CA minimal | 10000 | 3001 | 3000 | 3002 |
| Edited form · Zustand | 10000 | 1296 | 1296 | 1296 |
| Edited form · Pinia | 10000 | 5586 | 5584 | 5586 |
| Edited form · NgRx Signals | 10000 | 2132 | 2132 | 2132 |
| Edited form · CA production | 10000 | 5709 | 5709 | 5709 |
| 10 rows · Plain JS | 1000 | 1530 | 1528 | 1532 |
| 10 rows · CA minimal | 1000 | 3825 | 3824 | 3825 |
| 10 rows · Zustand | 1000 | 2443 | 2443 | 2444 |
| 10 rows · Pinia | 1000 | 6796 | 6796 | 6796 |
| 10 rows · NgRx Signals | 1000 | 3288 | 3288 | 3289 |
| 10 rows · CA production | 1000 | 6074 | 6072 | 6093 |
| 100 rows · Plain JS | 1000 | 10889 | 10889 | 10889 |
| 100 rows · CA minimal | 1000 | 13162 | 13162 | 13162 |
| 100 rows · Zustand | 1000 | 12524 | 12524 | 12525 |
| 100 rows · Pinia | 1000 | 16157 | 16157 | 16157 |
| 100 rows · NgRx Signals | 1000 | 12625 | 12623 | 12625 |
| 100 rows · CA production | 1000 | 15472 | 15472 | 15472 |
| 1,000 rows · Plain JS | 500 | 104546 | 104546 | 104546 |
| 1,000 rows · CA minimal | 500 | 106922 | 106922 | 106927 |
| 1,000 rows · Zustand | 500 | 113390 | 113390 | 113390 |
| 1,000 rows · Pinia | 500 | 110069 | 110069 | 110070 |
| 1,000 rows · NgRx Signals | 500 | 106404 | 106400 | 106404 |
| 1,000 rows · CA production | 500 | 109253 | 109253 | 109256 |
| 10,000 rows · Plain JS | 50 | 1040896 | 1040895 | 1040896 |
| 10,000 rows · CA minimal | 50 | 1043167 | 1043161 | 1043217 |
| 10,000 rows · Zustand | 50 | 1121712 | 1121712 | 1121716 |
| 10,000 rows · Pinia | 50 | 1046559 | 1046559 | 1046560 |
| 10,000 rows · NgRx Signals | 50 | 1042644 | 1042644 | 1042646 |
| 10,000 rows · CA production | 50 | 1045486 | 1045486 | 1046125 |

The range summarizes per-process averages at the largest population. Each process also verifies that all instances still respond individually after the final collection. Small differences depend on the adapter and the engine. These figures exclude mounted UI, startup, native memory and the cost of shared infrastructure.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · Node v26.12.1 · V8 14.6.202.34-node.40

zustand 5.1.0 · vue 3.5.47 · pinia 3.0.4 · @angular/core 22.3.2 · @angular/compiler 22.3.2 · @ngrx/signals 22.0.1 · @borshch/utilities 4.3.0 · valibot 1.6.0

Production source at `4813a7233cb0919cfe81f93928c974ba9a8f1028`.

[Methods](../memory.md#retained-heap-across-stores) · [Raw measurements](bench-retained.json) · [Allocation pressure](bench-allocations.md)
