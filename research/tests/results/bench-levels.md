# React presenter and component tests

![Median wall time by test count, with vertical bars spanning the middle half of runs](bench-levels.svg)

Wall times are medians in milliseconds, with the interquartile range in parentheses. Peak RSS is the median peak resident memory in MiB. Speedup divides component time by unit time.

| Tests | Unit ms (IQR) | Component ms (IQR) | Unit speedup | Unit MiB | Component MiB |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 651.9 (32.5) | 835.3 (54.5) | 1.28× | 217.1 | 241.0 |
| 100 | 649.2 (38.2) | 1627.8 (109.5) | 2.51× | 217.1 | 288.3 |
| 500 | 691.4 (36.0) | 4784.4 (432.5) | 6.92× | 224.5 | 541.0 |
| 1000 | 703.2 (31.7) | 8440.4 (382.0) | 12.00× | 226.3 | 943.7 |

From 10 to 1000 tests, the change in median wall time per 100 additional cases averaged **5.2 ms for unit tests** and **768.2 ms for component tests**. This endpoint estimate includes run-to-run noise, especially when startup accounts for most of the time.

## What the comparison covers

- Both levels run the [same five inputs](../../../packages/react-example/bench/order.test.tsx) equally often. They check Save availability for unchanged and modified orders, disabled editing during save, a missing address and a load failure.
- Both start a fresh Vitest process with jsdom, load the same dependencies and call the production presenter. Unit tests read the view model. Component tests also mount the full React order view with Mantine, check the DOM and unmount after each case.
- Each size uses 2 warmups and 10 measured rounds per level. The first level alternates each round. [Raw measurements](bench-levels.json) include process startup and cleanup.
- These are repetitions of five checks in one application. The component path also checks UI bindings. Neither path exercises user interactions or real network requests. The ratio depends on the view, test count and runner.
