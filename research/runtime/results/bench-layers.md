# Runtime cost of order updates

All times are microseconds per operation. The direct path calls the same production business rules and projections. The CA path routes the result through the application’s reactive state and adapters.

## Matched comparisons

| Operation | Direct | CA path | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Address edit → core presentation | 0.2303 | 0.2441 | +0.0138 | [-0.0579, +0.0855] | +0.0458 | 6.0% | Unresolved |
| Address edit → native view model | 2.4398 | 2.4752 | +0.0354 | [-0.0297, +0.1006] | +0.0001 | 1.5% | Unresolved |
| Status update · 10 rows | 0.2466 | 0.2994 | +0.0528 | [+0.0492, +0.0564] | +0.0532 | 21.4% | Higher |
| Status update · 100 rows | 0.8258 | 0.8796 | +0.0539 | [+0.0371, +0.0707] | +0.0606 | 6.5% | Higher |
| Status update · 1000 rows | 14.3386 | 14.4277 | +0.0891 | [-0.1111, +0.2893] | +0.0436 | 0.6% | Unresolved |
| Status update · 10000 rows | 238.5605 | 237.5783 | -0.9822 | [-7.3496, +5.3851] | -0.1032 | -0.4% | Unresolved |

The first row measures form wiring through the controller. The second includes the same native presenter on both sides. List rows begin at the saved-order handler and end at core presentation. The list paths both perform the same availability checks, validation and immutable replacement.

The differences use paired round means from timed batches of 32. Median Δ shows the middle of the paired differences and is less sensitive to slow runs. An interval spanning zero is marked unresolved. It does not establish equivalence.

## Address edits by round

| Round | Direct core | CA core | Core Δ | Direct UI | CA UI | UI Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.2117 | 0.2459 | +0.0342 | 2.4897 | 2.4359 | -0.0538 |
| 2 | 0.5198 | 0.2486 | -0.2712 | 2.6459 | 2.6268 | -0.0192 |
| 3 | 0.1941 | 0.2400 | +0.0458 | 2.4748 | 2.4690 | -0.0058 |
| 4 | 0.1946 | 0.2398 | +0.0453 | 2.3449 | 2.5520 | +0.2070 |
| 5 | 0.1942 | 0.2440 | +0.0498 | 2.3778 | 2.4015 | +0.0237 |
| 6 | 0.1951 | 0.2394 | +0.0443 | 2.4040 | 2.4100 | +0.0060 |
| 7 | 0.1996 | 0.2471 | +0.0475 | 2.4515 | 2.4429 | -0.0086 |
| 8 | 0.1988 | 0.2447 | +0.0458 | 2.4533 | 2.3989 | -0.0544 |
| 9 | 0.1966 | 0.2423 | +0.0457 | 2.3608 | 2.4472 | +0.0864 |
| 10 | 0.1988 | 0.2492 | +0.0504 | 2.3948 | 2.5677 | +0.1730 |

The controller took longer than the direct core path in 9 of 10 rounds. The slowest direct core round averaged 0.5198 µs. All rounds contribute equally to the mean difference.

Adding the native presenter to the controller path increased time by 2.2311 µs on average. This includes formatting and construction of the entire view model.

## Form breakdown

| Added step | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Atom delivery | 0.2303 | 0.2312 | +0.0009 | [-0.0722, +0.0740] | +0.0318 | 0.4% | Unresolved |
| AtomView projection | 0.2312 | 0.2458 | +0.0145 | [+0.0068, +0.0223] | +0.0126 | 6.3% | Higher |
| Change field use case | 0.2458 | 0.2473 | +0.0015 | [-0.0031, +0.0061] | +0.0006 | 0.6% | Unresolved |
| Facade and disposal guard | 0.2473 | 0.2452 | -0.0022 | [-0.0109, +0.0066] | +0.0021 | -0.9% | Unresolved |
| Controller adapter | 0.2452 | 0.2441 | -0.0010 | [-0.0044, +0.0023] | -0.0017 | -0.4% | Unresolved |

These adjacent comparisons are exploratory. Each path runs in a separate process, so JIT decisions and allocation patterns can change across paths. A negative estimate does not mean that a function takes negative time.

### Additional work performed

| Computation | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Core presentation | 0.1615 | 0.2303 | +0.0688 | [+0.0079, +0.1297] | +0.0423 | 42.6% | Higher |
| Native presenter on direct path | 0.2303 | 2.4398 | +2.2094 | [+2.1703, +2.2485] | +2.2024 | 959.2% | Higher |
| Native presenter on CA path | 0.2441 | 2.4752 | +2.2311 | [+2.1754, +2.2867] | +2.2004 | 914.0% | Higher |

These comparisons change the output. They describe the cost of computing more information and are excluded from the matched overhead estimates.

## Timing distributions

| Path | Batch mean/op | Run SD | Single mean | p50 | p95 | p99 | Single samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| entity | 0.1615 | 0.0175 | 0.4126 | 0.1670 | 0.2297 | 0.4043 | 16179708 |
| direct | 0.2303 | 0.1018 | 0.2419 | 0.2122 | 0.2792 | 0.3916 | 13311279 |
| atom | 0.2312 | 0.0042 | 0.2449 | 0.2500 | 0.2709 | 0.3333 | 12257733 |
| view | 0.2458 | 0.0094 | 0.2585 | 0.2500 | 0.3003 | 0.3712 | 11625617 |
| useCase | 0.2473 | 0.0103 | 0.2647 | 0.2500 | 0.3084 | 0.3999 | 11343410 |
| facade | 0.2452 | 0.0054 | 0.2582 | 0.2500 | 0.3002 | 0.3752 | 11626382 |
| controller | 0.2441 | 0.0036 | 0.2576 | 0.2500 | 0.3002 | 0.3502 | 11651911 |
| directUI | 2.4398 | 0.0875 | 2.5590 | 2.3875 | 3.0043 | 3.9875 | 1187997 |
| controllerUI | 2.4752 | 0.0791 | 2.4764 | 2.4250 | 2.6834 | 3.2043 | 1212448 |
| direct-10 | 0.2466 | 0.0055 | 0.2639 | 0.2500 | 0.3043 | 0.3710 | 11377585 |
| event-10 | 0.2994 | 0.0056 | 0.3135 | 0.2920 | 0.3463 | 0.5167 | 9580354 |
| direct-100 | 0.8258 | 0.0216 | 0.8280 | 0.7961 | 0.9457 | 1.1252 | 3624808 |
| event-100 | 0.8796 | 0.0120 | 0.9042 | 0.8750 | 1.0419 | 1.3125 | 3318645 |
| direct-1000 | 14.3386 | 0.1391 | 14.4364 | 14.0503 | 15.3209 | 18.1792 | 207852 |
| event-1000 | 14.4277 | 0.2403 | 14.4126 | 14.0874 | 15.2084 | 18.1985 | 208195 |
| direct-10000 | 238.5605 | 6.2757 | 239.5978 | 234.2376 | 256.3793 | 337.7031 | 12535 |
| event-10000 | 237.5783 | 7.8818 | 243.3078 | 233.9834 | 276.8376 | 426.3107 | 12412 |

Run SD is the sample standard deviation of batch means across rounds. Single statistics are averages of per-round statistics from separately timed individual operations. Sample counts are totals. The timer can quantize short operations.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · 36 GiB RAM · Node v26.12.1 · V8 14.6.202.34-node.40 · ICU 78.3 · Tinybench 6.2.5

Production source at `9ccb9126609036bd9cda575b7c952114f6f952f0`.

[Methods and limitations](../README.md) · [Per-process results](bench-layers.json)
