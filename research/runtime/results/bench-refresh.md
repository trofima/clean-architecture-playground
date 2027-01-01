# Updating one order in a 1,000-row list

[Method](../refresh.md) · [Raw rounds](bench-refresh.json) · [Worker](../scripts/refresh/worker.mjs)

## Latency in microseconds per operation

Each column averages ten process-level statistics with equal weight. Percentiles describe individual calls within a process.

| Path | Mean | Median | p95 | p99 |
| --- | ---: | ---: | ---: | ---: |
| Full refresh through presenter | 1065.94 | 910.16 | 3216.20 | 3640.31 |
| Saved event through presenter | 26.04 | 24.59 | 34.86 | 42.37 |
| Presenter with 1,000 new rows | 661.92 | 530.73 | 633.25 | 5826.33 |
| Presenter with one new row | 13.24 | 12.71 | 14.68 | 22.40 |

## Paired differences in mean latency

| Comparison | Change (µs) | Approximate 95% CI (µs) | Relative change |
| --- | ---: | ---: | ---: |
| Saved event minus refresh | -1039.90 | [-1052.05, -1027.76] | -97.6% |
| Warm minus cold presenter | -648.67 | [-663.11, -634.24] | -98.0% |

The saved event updates one known status locally. Refresh reloads and validates the whole list, publishes a loading state and then presents all the replacement rows. These operations have different responsibilities.

The presenter comparison holds row values and formatting logic constant. The warm input reuses 999 source objects and all 999 corresponding formatted items. Both inputs still require traversing 1,000 entries. The measurements exclude network delay, Angular change detection and browser rendering.

Node v26.12.1, V8 14.6.202.34-node.40, Tinybench 6.2.5, Apple M3 Pro, darwin 25.6.0 arm64. Source `04d47bdc128caa792569dacbbd68fbc3dc9ca274` with clean packages.
