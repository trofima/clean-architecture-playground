# Order updates across state management implementations

The same inputs produced matching synchronous outputs across all six implementations. These are warm Node.js measurements through one consumer. They exclude UI formatting, framework rendering and network requests.

## Mean time in microseconds

CA minimal is the primary comparison. CA production includes the full facade and serves as a reference.

| Operation | Plain JS | CA minimal | Zustand | Pinia | NgRx Signals | CA production |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit | 0.0808 | 0.2868 | 0.1141 | 0.5173 | 0.4770 | 0.2930 |
| 50 inputs | 2.1520 | 10.4327 | 3.9322 | 23.5224 | 21.8687 | 10.8730 |
| 10 rows | 0.0598 | 0.1460 | 0.0911 | 0.4824 | 0.4514 | 0.1502 |
| 100 rows | 0.3730 | 0.5979 | 0.4084 | 0.8052 | 0.7638 | 0.5980 |
| 1,000 rows | 6.7144 | 11.4624 | 6.8095 | 7.5275 | 7.3533 | 11.4645 |
| 10,000 rows | 89.5033 | 201.0615 | 88.8604 | 108.0619 | 92.7307 | 199.7220 |

A mixed edit is one field change. The 50-input row times an entire typing sequence.

Each list operation changes the payment status of the middle order.

## Interpreting the list results

All six implementations use `map` to update every matching row. The timed fixtures have unique IDs. A separate correctness check covers duplicate IDs. The alternatives check availability once. CA checks availability in the use case and again in the entity. None of the handlers revalidates saved statuses. These timings do not isolate the cost of individual checks.

## Paired differences

Positive values mean CA minimal took longer. Relative change uses the alternative as the denominator. The intervals cover mean differences across ten paired rounds and are pointwise. Small differences can be sensitive to process scheduling.

| Workload · alternative | Alternative | CA minimal | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Minimal time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit · Plain JS | 0.0808 | 0.2868 | +0.2060 | [+0.2039, +0.2080] | +0.2063 | 254.9% | Higher |
| Mixed edit · Zustand | 0.1141 | 0.2868 | +0.1727 | [+0.1706, +0.1748] | +0.1727 | 151.3% | Higher |
| Mixed edit · Pinia | 0.5173 | 0.2868 | -0.2305 | [-0.2390, -0.2220] | -0.2290 | -44.6% | Lower |
| Mixed edit · NgRx Signals | 0.4770 | 0.2868 | -0.1903 | [-0.1948, -0.1857] | -0.1903 | -39.9% | Lower |
| 50 inputs · Plain JS | 2.1520 | 10.4327 | +8.2807 | [+8.1249, +8.4364] | +8.2927 | 384.8% | Higher |
| 50 inputs · Zustand | 3.9322 | 10.4327 | +6.5004 | [+6.3400, +6.6609] | +6.4642 | 165.3% | Higher |
| 50 inputs · Pinia | 23.5224 | 10.4327 | -13.0898 | [-13.6332, -12.5463] | -13.0066 | -55.6% | Lower |
| 50 inputs · NgRx Signals | 21.8687 | 10.4327 | -11.4361 | [-11.6161, -11.2560] | -11.4865 | -52.3% | Lower |
| 10 rows · Plain JS | 0.0598 | 0.1460 | +0.0862 | [+0.0844, +0.0880] | +0.0862 | 144.1% | Higher |
| 10 rows · Zustand | 0.0911 | 0.1460 | +0.0549 | [+0.0524, +0.0574] | +0.0534 | 60.2% | Higher |
| 10 rows · Pinia | 0.4824 | 0.1460 | -0.3363 | [-0.3453, -0.3274] | -0.3394 | -69.7% | Lower |
| 10 rows · NgRx Signals | 0.4514 | 0.1460 | -0.3053 | [-0.3116, -0.2990] | -0.3019 | -67.6% | Lower |
| 100 rows · Plain JS | 0.3730 | 0.5979 | +0.2249 | [+0.2197, +0.2302] | +0.2238 | 60.3% | Higher |
| 100 rows · Zustand | 0.4084 | 0.5979 | +0.1896 | [+0.1862, +0.1930] | +0.1902 | 46.4% | Higher |
| 100 rows · Pinia | 0.8052 | 0.5979 | -0.2072 | [-0.2183, -0.1962] | -0.2058 | -25.7% | Lower |
| 100 rows · NgRx Signals | 0.7638 | 0.5979 | -0.1659 | [-0.1737, -0.1581] | -0.1615 | -21.7% | Lower |
| 1,000 rows · Plain JS | 6.7144 | 11.4624 | +4.7480 | [+4.6326, +4.8635] | +4.7393 | 70.7% | Higher |
| 1,000 rows · Zustand | 6.8095 | 11.4624 | +4.6529 | [+4.5085, +4.7973] | +4.6270 | 68.3% | Higher |
| 1,000 rows · Pinia | 7.5275 | 11.4624 | +3.9349 | [+3.7944, +4.0754] | +3.9003 | 52.3% | Higher |
| 1,000 rows · NgRx Signals | 7.3533 | 11.4624 | +4.1091 | [+3.9111, +4.3072] | +4.1573 | 55.9% | Higher |
| 10,000 rows · Plain JS | 89.5033 | 201.0615 | +111.5582 | [+109.2918, +113.8247] | +110.4218 | 124.6% | Higher |
| 10,000 rows · Zustand | 88.8604 | 201.0615 | +112.2011 | [+110.0544, +114.3477] | +111.7451 | 126.3% | Higher |
| 10,000 rows · Pinia | 108.0619 | 201.0615 | +92.9996 | [+90.4040, +95.5952] | +93.5011 | 86.1% | Higher |
| 10,000 rows · NgRx Signals | 92.7307 | 201.0615 | +108.3308 | [+104.1540, +112.5076] | +110.0511 | 116.8% | Higher |

## Production reference

Positive differences mean the production path took longer. The interval describes the entire difference between the two adapters, including setup-dependent effects on the measured operations.

| Operation | Minimal | Production | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Production time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit | 0.2868 | 0.2930 | +0.0063 | [+0.0041, +0.0084] | +0.0060 | 2.2% | Higher |
| 50 inputs | 10.4327 | 10.8730 | +0.4403 | [+0.3129, +0.5678] | +0.4543 | 4.2% | Higher |
| 10 rows | 0.1460 | 0.1502 | +0.0041 | [-0.0003, +0.0086] | +0.0056 | 2.8% | Unresolved |
| 100 rows | 0.5979 | 0.5980 | +0.0000 | [-0.0069, +0.0070] | -0.0008 | 0.0% | Unresolved |
| 1,000 rows | 11.4624 | 11.4645 | +0.0021 | [-0.1717, +0.1760] | -0.0969 | 0.0% | Unresolved |
| 10,000 rows | 201.0615 | 199.7220 | -1.3395 | [-3.9210, +1.2421] | -1.4996 | -0.7% | Unresolved |

## Individual timings in microseconds

| Workload · implementation | Run SD | Mean | p50 | p95 | p99 | Samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed edit · Plain JS | 0.0009 | 0.0918 | 0.0830 | 0.1250 | 0.1250 | 32692107 |
| Mixed edit · CA minimal | 0.0036 | 0.3014 | 0.2920 | 0.3422 | 0.4211 | 9957511 |
| Mixed edit · Zustand | 0.0016 | 0.1316 | 0.1250 | 0.1795 | 0.2044 | 22878043 |
| Mixed edit · Pinia | 0.0109 | 0.5336 | 0.5124 | 0.5918 | 0.7460 | 5626103 |
| Mixed edit · NgRx Signals | 0.0069 | 0.4867 | 0.4589 | 0.5626 | 0.7085 | 6164825 |
| Mixed edit · CA production | 0.0048 | 0.3110 | 0.2920 | 0.3627 | 0.4542 | 9647452 |
| 50 inputs · Plain JS | 0.0297 | 2.1279 | 2.0164 | 2.3540 | 2.8958 | 1410757 |
| 50 inputs · CA minimal | 0.2319 | 10.4598 | 9.9125 | 11.5335 | 19.1421 | 287013 |
| 50 inputs · Zustand | 0.0394 | 3.8636 | 3.6252 | 4.3000 | 5.5010 | 776830 |
| 50 inputs · Pinia | 0.6432 | 23.8433 | 22.7960 | 26.9209 | 61.7736 | 125979 |
| 50 inputs · NgRx Signals | 0.3122 | 21.8859 | 21.1708 | 24.1833 | 30.2168 | 137104 |
| 50 inputs · CA production | 0.1257 | 10.9673 | 10.3749 | 12.3751 | 18.9811 | 273633 |
| 10 rows · Plain JS | 0.0019 | 0.0762 | 0.0830 | 0.0881 | 0.1250 | 39385828 |
| 10 rows · CA minimal | 0.0034 | 0.1632 | 0.1667 | 0.1875 | 0.2172 | 18393393 |
| 10 rows · Zustand | 0.0010 | 0.1066 | 0.0881 | 0.1250 | 0.1791 | 28141486 |
| 10 rows · Pinia | 0.0123 | 0.5008 | 0.4753 | 0.5668 | 0.7707 | 6000287 |
| 10 rows · NgRx Signals | 0.0118 | 0.4665 | 0.4580 | 0.5416 | 0.7627 | 6436718 |
| 10 rows · CA production | 0.0038 | 0.1586 | 0.1662 | 0.1752 | 0.2131 | 18925348 |
| 100 rows · Plain JS | 0.0039 | 0.3905 | 0.3750 | 0.4252 | 0.5461 | 7682614 |
| 100 rows · CA minimal | 0.0063 | 0.6141 | 0.5881 | 0.6707 | 0.7962 | 4885652 |
| 100 rows · Zustand | 0.0094 | 0.4242 | 0.4163 | 0.4875 | 0.6543 | 7077298 |
| 100 rows · Pinia | 0.0188 | 0.8193 | 0.7959 | 0.9332 | 1.0876 | 3664039 |
| 100 rows · NgRx Signals | 0.0156 | 0.7792 | 0.7500 | 0.9124 | 1.1445 | 3850626 |
| 100 rows · CA production | 0.0087 | 0.6121 | 0.5840 | 0.6791 | 0.8043 | 4901414 |
| 1,000 rows · Plain JS | 0.0785 | 7.6058 | 6.5584 | 11.3457 | 12.6054 | 394552 |
| 1,000 rows · CA minimal | 0.1602 | 11.4845 | 11.2790 | 12.3457 | 14.5833 | 261281 |
| 1,000 rows · Zustand | 0.0835 | 6.9352 | 6.7541 | 7.4583 | 9.8210 | 432729 |
| 1,000 rows · Pinia | 0.1144 | 7.5037 | 7.3416 | 8.0916 | 9.6051 | 399851 |
| 1,000 rows · NgRx Signals | 0.1805 | 8.4594 | 7.3042 | 12.0376 | 13.1359 | 354806 |
| 1,000 rows · CA production | 0.1841 | 11.4891 | 11.2625 | 12.1918 | 14.5916 | 261243 |
| 10,000 rows · Plain JS | 1.2476 | 110.6267 | 108.7459 | 119.2750 | 131.3047 | 27127 |
| 10,000 rows · CA minimal | 2.6820 | 199.6505 | 196.5958 | 214.5000 | 230.3162 | 15032 |
| 10,000 rows · Zustand | 0.8009 | 109.8782 | 107.8749 | 116.9876 | 128.5101 | 27317 |
| 10,000 rows · Pinia | 1.9979 | 67.5193 | 66.3248 | 73.1583 | 82.3375 | 44445 |
| 10,000 rows · NgRx Signals | 4.9012 | 112.9672 | 111.4208 | 121.2540 | 131.0956 | 26627 |
| 10,000 rows · CA production | 2.1467 | 200.7255 | 198.1082 | 214.6667 | 238.4546 | 14954 |

Run SD describes the spread of batch means across rounds. Other timings average statistics from individual calls within each round. Timer granularity affects short calls.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · Node v26.12.1 · V8 14.6.202.34-node.40 · Tinybench 6.2.5

zustand 5.1.0 · vue 3.5.47 · pinia 3.0.4 · @angular/core 22.3.2 · @angular/compiler 22.3.2 · @ngrx/signals 22.0.1 · @borshch/utilities 4.3.0 · valibot 1.6.0

System activity averaged between 2.47 and 6.46 busy cores per worker, including the benchmark. All 360 measurements are included.

Production source at `4813a7233cb0919cfe81f93928c974ba9a8f1028`.

[Methods and limitations](../stores.md) · [Per-process measurements](bench-stores.json)
