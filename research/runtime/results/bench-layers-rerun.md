# Runtime cost of order updates

All times are microseconds per operation. The direct path calls the same production business rules and projections. The CA path routes the result through the application’s reactive state and adapters.

## Matched comparisons

| Operation | Direct | CA path | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Address edit → core presentation | 0.1965 | 0.2427 | +0.0461 | [+0.0447, +0.0475] | +0.0461 | 23.5% | Higher |
| Address edit → native view model | 2.4132 | 2.4600 | +0.0468 | [+0.0326, +0.0610] | +0.0431 | 1.9% | Higher |
| Status update · 10 rows | 0.2450 | 0.3016 | +0.0566 | [+0.0521, +0.0612] | +0.0579 | 23.1% | Higher |
| Status update · 100 rows | 0.8258 | 0.8870 | +0.0612 | [+0.0415, +0.0809] | +0.0550 | 7.4% | Higher |
| Status update · 1000 rows | 14.3302 | 14.3507 | +0.0205 | [-0.1418, +0.1827] | +0.0240 | 0.1% | Unresolved |
| Status update · 10000 rows | 236.0728 | 245.4708 | +9.3980 | [-5.4408, +24.2368] | +2.0108 | 4.0% | Unresolved |

The first row measures form wiring through the controller. The second includes the same native presenter on both sides. List rows begin at the saved-order handler and end at core presentation. The list paths both perform the same availability checks, validation and immutable replacement.

The differences use paired round means from timed batches of 32. Median Δ shows the middle of the paired differences and is less sensitive to slow runs. An interval spanning zero is marked unresolved. It does not establish equivalence.

## Address edits by round

| Round | Direct core | CA core | Core Δ | Direct UI | CA UI | UI Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.1978 | 0.2455 | +0.0478 | 2.4128 | 2.4548 | +0.0421 |
| 2 | 0.1953 | 0.2396 | +0.0443 | 2.4476 | 2.5166 | +0.0690 |
| 3 | 0.1979 | 0.2414 | +0.0435 | 2.3496 | 2.4065 | +0.0569 |
| 4 | 0.1936 | 0.2404 | +0.0468 | 2.3872 | 2.4314 | +0.0442 |
| 5 | 0.2003 | 0.2445 | +0.0442 | 2.4270 | 2.4593 | +0.0322 |
| 6 | 0.1955 | 0.2431 | +0.0477 | 2.5521 | 2.5804 | +0.0283 |
| 7 | 0.1954 | 0.2452 | +0.0498 | 2.3814 | 2.4171 | +0.0358 |
| 8 | 0.1968 | 0.2421 | +0.0453 | 2.3798 | 2.4606 | +0.0808 |
| 9 | 0.1953 | 0.2421 | +0.0468 | 2.3716 | 2.4328 | +0.0613 |
| 10 | 0.1973 | 0.2426 | +0.0453 | 2.4226 | 2.4401 | +0.0174 |

The controller took longer than the direct core path in 10 of 10 rounds. The slowest direct core round averaged 0.2003 µs. All rounds contribute equally to the mean difference.

Adding the native presenter to the controller path increased time by 2.2173 µs on average. This includes formatting and construction of the entire view model.

## Form breakdown

| Added step | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Atom delivery | 0.1965 | 0.2333 | +0.0367 | [+0.0322, +0.0412] | +0.0352 | 18.7% | Higher |
| AtomView projection | 0.2333 | 0.2445 | +0.0113 | [+0.0080, +0.0145] | +0.0112 | 4.8% | Higher |
| Change field use case | 0.2445 | 0.2437 | -0.0008 | [-0.0066, +0.0050] | +0.0007 | -0.3% | Unresolved |
| Facade and disposal guard | 0.2437 | 0.2455 | +0.0017 | [-0.0029, +0.0064] | +0.0013 | 0.7% | Unresolved |
| Controller adapter | 0.2455 | 0.2427 | -0.0028 | [-0.0063, +0.0007] | -0.0010 | -1.1% | Unresolved |

These adjacent comparisons are exploratory. Each path runs in a separate process, so JIT decisions and allocation patterns can change across paths. A negative estimate does not mean that a function takes negative time.

### Additional work performed

| Computation | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Core presentation | 0.1541 | 0.1965 | +0.0424 | [+0.0404, +0.0444] | +0.0433 | 27.5% | Higher |
| Native presenter on direct path | 0.1965 | 2.4132 | +2.2166 | [+2.1757, +2.2576] | +2.2043 | 1127.9% | Higher |
| Native presenter on CA path | 0.2427 | 2.4600 | +2.2173 | [+2.1799, +2.2547] | +2.2034 | 913.7% | Higher |

These comparisons change the output. They describe the cost of computing more information and are excluded from the matched overhead estimates.

## Timing distributions

| Path | Batch mean/op | Run SD | Single mean | p50 | p95 | p99 | Single samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| entity | 0.1541 | 0.0025 | 0.1684 | 0.1669 | 0.2089 | 0.2542 | 17829964 |
| direct | 0.1965 | 0.0019 | 0.2079 | 0.2080 | 0.2500 | 0.2920 | 14437180 |
| atom | 0.2333 | 0.0067 | 0.2447 | 0.2500 | 0.2875 | 0.3377 | 12270359 |
| view | 0.2445 | 0.0054 | 0.2547 | 0.2500 | 0.2961 | 0.3460 | 11786319 |
| useCase | 0.2437 | 0.0052 | 0.2594 | 0.2500 | 0.3043 | 0.3545 | 11575304 |
| facade | 0.2455 | 0.0037 | 0.2572 | 0.2500 | 0.2961 | 0.3502 | 11666772 |
| controller | 0.2427 | 0.0020 | 0.2600 | 0.2500 | 0.3044 | 0.3836 | 11555593 |
| directUI | 2.4132 | 0.0571 | 2.4343 | 2.3710 | 2.5876 | 3.4332 | 1232799 |
| controllerUI | 2.4600 | 0.0520 | 2.4865 | 2.4417 | 2.7001 | 3.1791 | 1206718 |
| direct-10 | 0.2450 | 0.0048 | 0.2588 | 0.2500 | 0.2920 | 0.3710 | 11592827 |
| event-10 | 0.3016 | 0.0056 | 0.3151 | 0.2920 | 0.3587 | 0.5000 | 9526043 |
| direct-100 | 0.8258 | 0.0142 | 0.8343 | 0.7961 | 0.9667 | 1.1541 | 3597301 |
| event-100 | 0.8870 | 0.0196 | 0.8986 | 0.8709 | 1.0417 | 1.3083 | 3339081 |
| direct-1000 | 14.3302 | 0.1692 | 14.4570 | 14.0918 | 15.4125 | 19.7489 | 207557 |
| event-1000 | 14.3507 | 0.1274 | 14.5467 | 14.1292 | 16.0083 | 18.4513 | 206314 |
| direct-10000 | 236.0728 | 3.2721 | 234.8601 | 231.3792 | 249.6750 | 285.5304 | 12781 |
| event-10000 | 245.4708 | 20.1462 | 240.0995 | 232.9022 | 292.0541 | 320.8912 | 12537 |

Run SD is the sample standard deviation of batch means across rounds. Single statistics are averages of per-round statistics from separately timed individual operations. Sample counts are totals. The timer can quantize short operations.

## System activity during the rerun

The median across all workers was 3.7300 busy cores. The table shows the 10,000-row event path in each round. The busy-core estimate includes all processes during the worker lifetime. Worker CPU time covers batch warm-up, measurement and statistics across all worker threads. It can exceed elapsed time. The JSON also includes one-minute system load averages.

| Round | Mean µs | System busy cores | Worker CPU / elapsed |
| --- | ---: | ---: | ---: |
| 1 | 237.3188 | 3.3172 | 1.0024 |
| 2 | 240.3338 | 3.3331 | 1.0069 |
| 3 | 239.8792 | 3.4541 | 1.0070 |
| 4 | 237.2258 | 5.2604 | 1.0059 |
| 5 | 239.2355 | 3.1208 | 1.0075 |
| 6 | 252.3359 | 5.3857 | 0.9820 |
| 7 | 301.0508 | 7.2292 | 0.9291 |
| 8 | 235.2061 | 3.2486 | 1.0066 |
| 9 | 234.8119 | 2.9546 | 1.0071 |
| 10 | 237.3100 | 5.3620 | 1.0060 |

All measurements are retained. These counters can reveal coincident load but cannot identify its cause. The [first run](bench-layers.md) did not record load.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · 36 GiB RAM · Node v26.12.1 · V8 14.6.202.34-node.40 · ICU 78.3 · Tinybench 6.2.5

Production source at `9ccb9126609036bd9cda575b7c952114f6f952f0`.

[Methods and limitations](../README.md) · [Per-process results](bench-layers-rerun.json)
