# Runtime cost of order updates

All times are microseconds per operation. The direct path calls the same production business rules and projections. The CA path routes the result through the application’s reactive state and adapters.

## Matched comparisons

| Operation | Direct | CA path | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Address edit → core presentation | 0.1948 | 0.2429 | +0.0482 | [+0.0468, +0.0496] | +0.0479 | 24.7% | Higher |
| Address edit → native view model | 2.3927 | 2.4328 | +0.0401 | [+0.0219, +0.0583] | +0.0448 | 1.7% | Higher |
| Status update · 10 rows | 0.0919 | 0.1511 | +0.0592 | [+0.0574, +0.0610] | +0.0591 | 64.4% | Higher |
| Status update · 100 rows | 0.5336 | 0.5952 | +0.0617 | [+0.0563, +0.0671] | +0.0613 | 11.6% | Higher |
| Status update · 1000 rows | 11.2904 | 11.3768 | +0.0863 | [-0.0092, +0.1819] | +0.0942 | 0.8% | Unresolved |
| Status update · 10000 rows | 200.9630 | 200.9845 | +0.0216 | [-3.0628, +3.1060] | -0.5831 | 0.0% | Unresolved |

The first row measures form wiring through the controller. The second includes the same native presenter on both sides. List rows begin with an already validated saved order and end at core presentation. Both paths perform the same availability checks and immutable replacement.

The differences use paired round means from timed batches of 32. Median Δ shows the middle of the paired differences and is less sensitive to slow runs. An interval spanning zero is marked unresolved. It does not establish equivalence.

## Address edits by round

| Round | Direct core | CA core | Core Δ | Direct UI | CA UI | UI Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.1918 | 0.2432 | +0.0514 | 2.4051 | 2.4432 | +0.0381 |
| 2 | 0.1959 | 0.2444 | +0.0485 | 2.3922 | 2.4396 | +0.0474 |
| 3 | 0.1940 | 0.2400 | +0.0460 | 2.3673 | 2.4233 | +0.0560 |
| 4 | 0.1957 | 0.2417 | +0.0460 | 2.4168 | 2.4080 | -0.0089 |
| 5 | 0.1960 | 0.2433 | +0.0473 | 2.3911 | 2.4333 | +0.0422 |
| 6 | 0.1945 | 0.2436 | +0.0491 | 2.4021 | 2.4383 | +0.0362 |
| 7 | 0.1952 | 0.2416 | +0.0464 | 2.3552 | 2.4059 | +0.0507 |
| 8 | 0.1955 | 0.2455 | +0.0500 | 2.3889 | 2.4560 | +0.0671 |
| 9 | 0.1959 | 0.2425 | +0.0466 | 2.4510 | 2.4537 | +0.0027 |
| 10 | 0.1931 | 0.2435 | +0.0505 | 2.3569 | 2.4265 | +0.0696 |

The controller took longer than the direct core path in 10 of 10 rounds. The slowest direct core round averaged 0.1960 µs. All rounds contribute equally to the mean difference.

Adding the native presenter to the controller path increased time by 2.1898 µs on average. This includes formatting and construction of the entire view model.

## Form breakdown

| Added step | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Atom delivery | 0.1948 | 0.2328 | +0.0381 | [+0.0341, +0.0421] | +0.0363 | 19.5% | Higher |
| AtomView projection | 0.2328 | 0.2416 | +0.0087 | [+0.0038, +0.0136] | +0.0104 | 3.7% | Higher |
| Change field use case | 0.2416 | 0.2405 | -0.0010 | [-0.0030, +0.0009] | -0.0007 | -0.4% | Unresolved |
| Facade and disposal guard | 0.2405 | 0.2426 | +0.0020 | [+0.0010, +0.0031] | +0.0022 | 0.8% | Higher |
| Controller adapter | 0.2426 | 0.2429 | +0.0004 | [-0.0014, +0.0022] | -0.0002 | 0.2% | Unresolved |

These adjacent comparisons are exploratory. Each path runs in a separate process, so JIT decisions and allocation patterns can change across paths. A negative estimate does not mean that a function takes negative time.

### Additional work performed

| Computation | Before | After | Mean Δ | 95% CI for mean Δ | Median Δ | Relative | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Core presentation | 0.1519 | 0.1948 | +0.0429 | [+0.0414, +0.0444] | +0.0431 | 28.2% | Higher |
| Native presenter on direct path | 0.1948 | 2.3927 | +2.1979 | [+2.1774, +2.2184] | +2.1957 | 1128.5% | Higher |
| Native presenter on CA path | 0.2429 | 2.4328 | +2.1898 | [+2.1783, +2.2014] | +2.1924 | 901.4% | Higher |

These comparisons change the output. They describe the cost of computing more information and are excluded from the matched overhead estimates.

## Timing distributions

| Path | Batch mean/op | Run SD | Single mean | p50 | p95 | p99 | Single samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| entity | 0.1519 | 0.0012 | 0.1659 | 0.1670 | 0.2087 | 0.2500 | 18087134 |
| direct | 0.1948 | 0.0014 | 0.2071 | 0.2080 | 0.2500 | 0.2920 | 14489141 |
| atom | 0.2328 | 0.0048 | 0.2475 | 0.2500 | 0.3000 | 0.3421 | 12124942 |
| view | 0.2416 | 0.0032 | 0.2539 | 0.2500 | 0.2920 | 0.3422 | 11822301 |
| useCase | 0.2405 | 0.0015 | 0.2545 | 0.2500 | 0.2920 | 0.3422 | 11790009 |
| facade | 0.2426 | 0.0017 | 0.2568 | 0.2500 | 0.2920 | 0.3545 | 11683025 |
| controller | 0.2429 | 0.0016 | 0.2559 | 0.2500 | 0.2920 | 0.3504 | 11723822 |
| directUI | 2.3927 | 0.0290 | 2.4287 | 2.3794 | 2.5502 | 3.1876 | 1235468 |
| controllerUI | 2.4328 | 0.0171 | 2.4809 | 2.4168 | 2.6710 | 3.2374 | 1210462 |
| direct-10 | 0.0919 | 0.0010 | 0.1096 | 0.1209 | 0.1250 | 0.1668 | 27369889 |
| event-10 | 0.1511 | 0.0025 | 0.1571 | 0.1661 | 0.1711 | 0.2090 | 19104118 |
| direct-100 | 0.5336 | 0.0047 | 0.5604 | 0.5420 | 0.6836 | 0.9168 | 5361551 |
| event-100 | 0.5952 | 0.0047 | 0.6106 | 0.5921 | 0.6459 | 0.8003 | 4914203 |
| direct-1000 | 11.2904 | 0.1022 | 11.9572 | 11.1166 | 20.4207 | 21.0121 | 250949 |
| event-1000 | 11.3768 | 0.0702 | 11.4756 | 11.2833 | 11.9749 | 16.0375 | 261565 |
| direct-10000 | 200.9630 | 2.4271 | 201.5394 | 198.9752 | 214.7959 | 231.2586 | 14894 |
| event-10000 | 200.9845 | 3.4327 | 200.1312 | 197.8126 | 212.9168 | 228.8374 | 14998 |

Run SD is the sample standard deviation of batch means across rounds. Single statistics are averages of per-round statistics from separately timed individual operations. Sample counts are totals. The timer can quantize short operations.

## System activity during measurement

The median across all workers was 2.9791 busy cores. The table shows the 10,000-row event path in each round. The busy-core estimate includes all processes during the worker lifetime. Worker CPU time covers batch warm-up, measurement and statistics across all worker threads. It can exceed elapsed time. The JSON also includes one-minute system load averages.

| Round | Mean µs | System busy cores | Worker CPU / elapsed |
| --- | ---: | ---: | ---: |
| 1 | 198.7447 | 2.8838 | 1.0058 |
| 2 | 201.6417 | 2.7277 | 1.0057 |
| 3 | 200.2238 | 4.3793 | 1.0050 |
| 4 | 209.8449 | 2.9529 | 1.0052 |
| 5 | 202.7719 | 2.9199 | 1.0047 |
| 6 | 200.1285 | 2.8633 | 1.0059 |
| 7 | 198.2286 | 2.5622 | 1.0057 |
| 8 | 198.1978 | 2.6111 | 1.0058 |
| 9 | 199.5772 | 4.3110 | 1.0058 |
| 10 | 200.4862 | 4.1614 | 1.0055 |

All measurements are retained. These counters can reveal coincident load but cannot identify its cause.

## Environment

Apple M3 Pro · darwin 25.6.0 arm64 · 36 GiB RAM · Node v26.12.1 · V8 14.6.202.34-node.40 · ICU 78.3 · Tinybench 6.2.5

Production source at `d1b6e6686f3fa4b95a7e6222ac7173a2700c946f`.

[Methods and limitations](../README.md) · [Per-process results](bench-layers.json)
