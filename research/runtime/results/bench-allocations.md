# Allocation pressure across state management implementations

Each cell shows median cumulative V8 allocation in bytes per operation over ten independent processes. A typing operation covers 50 inputs. A list operation changes one order in the middle of the page. These figures include memory reclaimed during the loop.

CA minimal is the primary comparison. CA production includes the full facade and serves as a reference.

| Operation | Plain JS | CA minimal | Zustand | Pinia | NgRx Signals | CA production |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit | 322.2 | 829.8 | 607.2 | 1506.4 | 2712.4 | 906.1 |
| 50 inputs | 17189.7 | 35276.1 | 31155.9 | 75756.1 | 135540.9 | 39240.2 |
| 10 rows | 459.2 | 856.3 | 750.9 | 1659.2 | 2826.0 | 865.7 |
| 100 rows | 1165.0 | 1513.2 | 1450.6 | 2380.3 | 3546.4 | 1520.0 |
| 1,000 rows | 8552.0 | 9231.4 | 8941.2 | 9829.4 | 11033.8 | 9212.0 |
| 10,000 rows | 89073.1 | 88629.1 | 88747.2 | 88237.1 | 87842.8 | 88580.6 |

## CA minimal relative to each alternative

Positive values mean CA minimal allocated more bytes. Each percentage compares the two medians for that workload.

| Operation | Plain JS | Zustand | Pinia | NgRx Signals |
| --- | ---: | ---: | ---: | ---: |
| Mixed edit | +157.5% | +36.7% | -44.9% | -69.4% |
| 50 inputs | +105.2% | +13.2% | -53.4% | -74.0% |
| 10 rows | +86.5% | +14.0% | -48.4% | -69.7% |
| 100 rows | +29.9% | +4.3% | -36.4% | -57.3% |
| 1,000 rows | +7.9% | +3.2% | -6.1% | -16.3% |
| 10,000 rows | -0.5% | -0.1% | +0.4% | +0.9% |

## Variation and garbage collection

Min and max are process averages in bytes per operation. GC counts and summed GC duration are medians per measured loop. Compare these totals only within a workload because the operation counts vary.

| Workload · path | Operations | Min B/op | Max B/op | Minor GCs | Major GCs | GC ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit · Plain JS | 100000 | 316.0 | 324.3 | 15 | 0 | 0.51 |
| Mixed edit · CA minimal | 100000 | 823.1 | 832.6 | 39 | 0 | 1.47 |
| Mixed edit · Zustand | 100000 | 606.5 | 608.5 | 29 | 0 | 1.04 |
| Mixed edit · Pinia | 100000 | 1501.4 | 1509.4 | 36 | 0 | 1.31 |
| Mixed edit · NgRx Signals | 100000 | 2709.1 | 2721.3 | 16 | 0 | 0.77 |
| Mixed edit · CA production | 100000 | 895.9 | 910.0 | 42 | 0 | 1.57 |
| 50 inputs · Plain JS | 2000 | 17119.4 | 17290.9 | 16 | 0 | 0.70 |
| 50 inputs · CA minimal | 2000 | 34696.4 | 35784.3 | 33 | 0 | 1.09 |
| 50 inputs · Zustand | 2000 | 31045.3 | 31224.6 | 29 | 0 | 1.04 |
| 50 inputs · Pinia | 2000 | 75600.8 | 75980.2 | 36 | 0 | 1.34 |
| 50 inputs · NgRx Signals | 2000 | 135399.3 | 135719.6 | 16 | 0 | 0.76 |
| 50 inputs · CA production | 2000 | 38443.8 | 39473.8 | 36 | 0 | 1.21 |
| 10 rows · Plain JS | 100000 | 453.8 | 483.0 | 21 | 0 | 0.75 |
| 10 rows · CA minimal | 100000 | 847.8 | 862.9 | 39 | 0 | 1.42 |
| 10 rows · Zustand | 100000 | 739.7 | 757.9 | 34 | 0 | 1.16 |
| 10 rows · Pinia | 100000 | 1645.0 | 1674.5 | 39 | 0 | 1.62 |
| 10 rows · NgRx Signals | 100000 | 2823.8 | 2830.2 | 16 | 0 | 0.80 |
| 10 rows · CA production | 100000 | 853.2 | 873.4 | 39 | 0 | 1.41 |
| 100 rows · Plain JS | 100000 | 1162.4 | 1170.8 | 56 | 0 | 1.75 |
| 100 rows · CA minimal | 100000 | 1508.3 | 1527.1 | 72 | 0 | 2.35 |
| 100 rows · Zustand | 100000 | 1444.2 | 1479.1 | 69 | 0 | 2.19 |
| 100 rows · Pinia | 100000 | 2368.7 | 2394.8 | 56 | 0 | 2.19 |
| 100 rows · NgRx Signals | 100000 | 3545.5 | 3560.0 | 21 | 0 | 1.03 |
| 100 rows · CA production | 100000 | 1517.0 | 1525.2 | 72 | 0 | 2.35 |
| 1,000 rows · Plain JS | 10000 | 8545.9 | 8608.5 | 41 | 0 | 1.36 |
| 1,000 rows · CA minimal | 10000 | 9202.2 | 9249.5 | 44 | 0 | 1.65 |
| 1,000 rows · Zustand | 10000 | 8899.7 | 8999.8 | 42 | 0 | 1.44 |
| 1,000 rows · Pinia | 10000 | 9775.7 | 9998.8 | 23 | 0 | 0.93 |
| 1,000 rows · NgRx Signals | 10000 | 11004.8 | 11091.0 | 6 | 0 | 0.44 |
| 1,000 rows · CA production | 10000 | 9179.4 | 9239.9 | 44 | 0 | 1.51 |
| 10,000 rows · Plain JS | 1000 | 88704.5 | 89340.9 | 10 | 0 | 0.58 |
| 10,000 rows · CA minimal | 1000 | 88516.3 | 89536.1 | 10 | 0 | 0.66 |
| 10,000 rows · Zustand | 1000 | 88121.4 | 89106.8 | 10 | 0 | 0.56 |
| 10,000 rows · Pinia | 1000 | 88034.7 | 88711.1 | 10 | 0 | 0.60 |
| 10,000 rows · NgRx Signals | 1000 | 87724.5 | 88025.1 | 5 | 0 | 0.45 |
| 10,000 rows · CA production | 1000 | 88319.3 | 88817.1 | 10 | 0 | 0.65 |

## Scope and environment

The headless adapters from the [store comparison](../stores.md) deliver a synchronous snapshot per change. Store initialization, rendering and formatting are excluded. Results depend on the update algorithms, validation, reactive subscriptions and V8. They do not measure retained heap or leaks.

Apple M3 Pro · darwin 25.6.0 arm64 · Node v26.12.1 · V8 14.6.202.34-node.40

zustand 5.1.0 · vue 3.5.47 · pinia 3.0.4 · @angular/core 22.3.2 · @angular/compiler 22.3.2 · @ngrx/signals 22.0.1 · @borshch/utilities 4.3.0 · valibot 1.6.0

Production source at `4813a7233cb0919cfe81f93928c974ba9a8f1028`.

[Methods](../memory.md) · [Raw measurements](bench-allocations.json) · [Retained heap and layer costs](bench-memory.md)
