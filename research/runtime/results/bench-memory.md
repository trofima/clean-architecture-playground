# Memory and scaling of order state

An active edited form retained about **4.97 KiB more** through CA than the direct core path. Including the same native presenter on both sides, the difference was **5.04 KiB**. These estimates include the live facade, controller, subscription and associated state.

## Retained heap per form

| Configuration | Median KiB | Median bytes | Min bytes | Max bytes |
| --- | ---: | ---: | ---: | ---: |
| Edited entity | 0.48 | 490 | 490 | 490 |
| Direct core | 0.58 | 595 | 595 | 596 |
| Facade before loading | 3.97 | 4068 | 4068 | 4068 |
| Loaded facade before subscribing | 4.90 | 5020 | 5020 | 5021 |
| CA core | 5.56 | 5690 | 5690 | 5690 |
| Direct with native presenter | 1.06 | 1090 | 1090 | 1090 |
| CA with native presenter | 6.11 | 6252 | 6251 | 6252 |

Each estimate divides post-GC heap growth by 10,000 retained instances. The range spans ten fresh processes. The direct cases retain state and the latest output. Facade-only cases show separate lifecycle stages. The rows are independent measurements and should not be added.

## Retained heap per list

| Orders | Direct KiB | CA core KiB | Extra KiB | CA with native presenter KiB | CA core bytes/row |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10 | 1.32 | 5.77 | 4.45 | 7.92 | 590.9 |
| 100 | 10.46 | 14.92 | 4.46 | 33.92 | 152.8 |
| 1000 | 102.14 | 106.56 | 4.43 | 294.33 | 109.1 |
| 10000 | 1018.97 | 1026.57 | 7.61 | 2898.95 | 105.1 |

Extra KiB is the difference of the two core medians per list. The last column includes fixed per-list costs. The native presenter retains a formatted row for each order alongside the core list. Shared source strings and fixtures are excluded. At 10,000 rows only ten lists fit the sampling budget, making small differences less precise.

## Allocation pressure during 100,000 address edits

| Path | Bytes/edit | Total MiB | Minor GCs | Major GCs | GC duration ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct core | 778 | 74.21 | 37 | 0 | 1.42 |
| Atom with direct projection | 957 | 91.23 | 45 | 0 | 1.59 |
| CA core | 1023 | 97.58 | 48 | 0 | 1.72 |
| Direct with native presenter | 2058 | 196.22 | 99 | 0 | 3.28 |
| CA with native presenter | 2269 | 216.43 | 109 | 0 | 3.69 |

Medians across ten processes. Total MiB counts cumulative V8 allocations, including reclaimed objects. GC durations sum observed events during the loop. No forced collections occur inside the loop.

## Time to update the middle order

| Orders | Q1 direct µs | Q1 CA production µs | Q2 CA minimal µs | Q2 CA production µs | Zustand µs | Pinia µs | NgRx Signals µs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 0.092 | 0.151 | 0.146 | 0.150 | 0.091 | 0.482 | 0.451 |
| 100 | 0.534 | 0.595 | 0.598 | 0.598 | 0.408 | 0.805 | 0.764 |
| 1000 | 11.290 | 11.377 | 11.462 | 11.465 | 6.810 | 7.528 | 7.353 |
| 10000 | 200.963 | 200.985 | 201.061 | 199.722 | 88.860 | 108.062 | 92.731 |

These means come from the earlier [layer](bench-layers.md) and [store](bench-stores.md) experiments. The two CA production columns are independent runs. Q2 uses CA minimal for comparison with the other stores. Within Q1, both paths perform the same list scans and immutable replacement. Q2 uses different implementations. The memory experiment does not retime these paths.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · Node v26.12.1 · V8 14.6.202.34-node.40

Memory source `4813a7233cb0919cfe81f93928c974ba9a8f1028`. Timing revisions Q1 `d1b6e66` and Q2 `4813a72`.

[Allocation comparison across stores](bench-allocations.md) · [Method and limitations](../memory.md) · [Raw measurements](bench-memory.json)
