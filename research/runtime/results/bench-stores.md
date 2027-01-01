# Order updates across state management implementations

The same inputs produced matching synchronous outputs across all five implementations. These are warm Node.js measurements through one consumer. They exclude UI formatting, framework rendering and network requests.

## Mean time in microseconds

| Operation | Plain JS | CA | Zustand | Pinia | NgRx Signals |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10 rows | 0.0591 | 0.1482 | 0.0909 | 0.4794 | 0.4468 |
| 100 rows | 0.3725 | 0.5933 | 0.4043 | 0.7958 | 0.7527 |
| 1,000 rows | 6.6605 | 11.3899 | 6.7768 | 7.4316 | 7.2110 |
| 10,000 rows | 88.1631 | 201.0801 | 89.1892 | 106.8234 | 89.5357 |

Each list operation changes the payment status of the middle order.

## Interpreting the list results

All five implementations use `map` to update every matching row. The timed fixtures have unique IDs. A separate correctness check covers duplicate IDs. The alternatives check availability once. CA checks availability in the use case and again in the entity. None of the handlers revalidates saved statuses. These timings do not isolate the cost of individual checks.

## Paired differences

Positive values mean CA took longer. Relative change uses the alternative as the denominator. The intervals cover mean differences across ten paired rounds and are pointwise. Small differences can be sensitive to process scheduling.

| Workload · alternative | Alternative | CA | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | CA time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 rows · Plain JS | 0.0591 | 0.1482 | +0.0892 | [+0.0871, +0.0913] | +0.0898 | 151.0% | Higher |
| 10 rows · Zustand | 0.0909 | 0.1482 | +0.0574 | [+0.0552, +0.0595] | +0.0570 | 63.1% | Higher |
| 10 rows · Pinia | 0.4794 | 0.1482 | -0.3311 | [-0.3369, -0.3254] | -0.3332 | -69.1% | Lower |
| 10 rows · NgRx Signals | 0.4468 | 0.1482 | -0.2985 | [-0.3023, -0.2948] | -0.2975 | -66.8% | Lower |
| 100 rows · Plain JS | 0.3725 | 0.5933 | +0.2209 | [+0.2181, +0.2236] | +0.2201 | 59.3% | Higher |
| 100 rows · Zustand | 0.4043 | 0.5933 | +0.1890 | [+0.1860, +0.1919] | +0.1893 | 46.7% | Higher |
| 100 rows · Pinia | 0.7958 | 0.5933 | -0.2024 | [-0.2118, -0.1931] | -0.1971 | -25.4% | Lower |
| 100 rows · NgRx Signals | 0.7527 | 0.5933 | -0.1594 | [-0.1642, -0.1546] | -0.1591 | -21.2% | Lower |
| 1,000 rows · Plain JS | 6.6605 | 11.3899 | +4.7295 | [+4.6554, +4.8035] | +4.7402 | 71.0% | Higher |
| 1,000 rows · Zustand | 6.7768 | 11.3899 | +4.6132 | [+4.5339, +4.6924] | +4.5946 | 68.1% | Higher |
| 1,000 rows · Pinia | 7.4316 | 11.3899 | +3.9584 | [+3.9234, +3.9934] | +3.9504 | 53.3% | Higher |
| 1,000 rows · NgRx Signals | 7.2110 | 11.3899 | +4.1789 | [+4.0867, +4.2711] | +4.1947 | 58.0% | Higher |
| 10,000 rows · Plain JS | 88.1631 | 201.0801 | +112.9170 | [+110.8185, +115.0155] | +112.3467 | 128.1% | Higher |
| 10,000 rows · Zustand | 89.1892 | 201.0801 | +111.8909 | [+109.8412, +113.9407] | +110.8120 | 125.5% | Higher |
| 10,000 rows · Pinia | 106.8234 | 201.0801 | +94.2568 | [+91.7314, +96.7822] | +94.2466 | 88.2% | Higher |
| 10,000 rows · NgRx Signals | 89.5357 | 201.0801 | +111.5444 | [+109.6818, +113.4070] | +111.5817 | 124.6% | Higher |

## Individual timings in microseconds

| Workload · implementation | Run SD | Mean | p50 | p95 | p99 | Samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 rows · Plain JS | 0.0005 | 0.0746 | 0.0830 | 0.0881 | 0.1250 | 40229285 |
| 10 rows · CA | 0.0031 | 0.1581 | 0.1662 | 0.1711 | 0.2090 | 18981623 |
| 10 rows · Zustand | 0.0008 | 0.1055 | 0.0881 | 0.1250 | 0.1666 | 28450559 |
| 10 rows · Pinia | 0.0070 | 0.4970 | 0.4876 | 0.5378 | 0.7000 | 6038378 |
| 10 rows · NgRx Signals | 0.0049 | 0.5455 | 0.5164 | 0.5999 | 1.1249 | 6095050 |
| 100 rows · Plain JS | 0.0021 | 0.3890 | 0.3750 | 0.4211 | 0.5502 | 7713344 |
| 100 rows · CA | 0.0034 | 0.6087 | 0.5840 | 0.6580 | 0.7961 | 4928521 |
| 100 rows · Zustand | 0.0017 | 0.4225 | 0.4164 | 0.4626 | 0.6293 | 7100917 |
| 100 rows · Pinia | 0.0129 | 0.8126 | 0.7919 | 0.8875 | 1.0660 | 3692565 |
| 100 rows · NgRx Signals | 0.0040 | 0.7766 | 0.7500 | 0.8998 | 1.1168 | 3863239 |
| 1,000 rows · Plain JS | 0.0586 | 7.5769 | 6.5792 | 11.2873 | 11.9082 | 396073 |
| 1,000 rows · CA | 0.0697 | 11.4431 | 11.2418 | 11.9332 | 14.5699 | 262207 |
| 1,000 rows · Zustand | 0.0595 | 6.9263 | 6.7500 | 7.2875 | 8.8415 | 433283 |
| 1,000 rows · Pinia | 0.0362 | 7.5589 | 7.3793 | 7.9500 | 9.6792 | 397019 |
| 1,000 rows · NgRx Signals | 0.1190 | 8.3098 | 7.1791 | 11.9543 | 12.6528 | 361174 |
| 10,000 rows · Plain JS | 0.9575 | 109.6234 | 107.9083 | 118.4165 | 131.3832 | 27378 |
| 10,000 rows · CA | 2.6757 | 200.2145 | 197.9042 | 213.0375 | 231.6329 | 14993 |
| 10,000 rows · Zustand | 1.2370 | 109.0033 | 107.6292 | 116.4498 | 127.6793 | 27528 |
| 10,000 rows · Pinia | 1.3129 | 67.9935 | 66.5688 | 73.4250 | 86.5595 | 44142 |
| 10,000 rows · NgRx Signals | 0.6941 | 111.3597 | 110.0333 | 118.7042 | 129.3034 | 26960 |

Run SD describes the spread of batch means across rounds. Other timings average statistics from individual calls within each round. Timer granularity affects short calls.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · Node v26.12.1 · V8 14.6.202.34-node.40 · Tinybench 6.2.5

zustand 5.1.0 · vue 3.5.47 · pinia 3.0.4 · @angular/core 22.3.2 · @angular/compiler 22.3.2 · @ngrx/signals 22.0.1 · @borshch/utilities 4.3.0 · valibot 1.6.0

System activity averaged between 2.63 and 6.58 busy cores per worker, including the benchmark. All 200 measurements are included.

Production source at `d1b6e6686f3fa4b95a7e6222ac7173a2700c946f`.

[Methods and limitations](../stores.md) · [Per-process measurements](bench-stores.json)
