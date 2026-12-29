# Test benchmarks

## How Clean Architecture helps

**Clean Architecture (CA) test suites ran faster and used less peak memory in all six examples**, even with the shared domain and core tests included in every CA run. The table compares [medians from ten runs](results/bench-compare.md) against each framework’s conventional implementation (BP).

| Example | CA time | BP time | CA speedup | Peak memory saved with CA |
| --- | ---: | ---: | ---: | ---: |
| Native | 0.97 s | 5.63 s | 5.80× | 68.4% |
| React | 1.82 s | 2.85 s | 1.56× | 29.1% |
| Vue | 1.48 s | 5.26 s | 3.56× | 70.9% |
| Angular | 2.94 s | 3.44 s | 1.17× | 5.0% |
| Svelte | 2.65 s | 4.48 s | 1.69× | 33.4% |
| React Native | 1.95 s | 3.36 s | 1.72× | 38.5% |

CA lets developers test business rules in the core and much of the controller and presenter logic without rendering a UI. Across all six apps, CA used [66% fewer lines of test fixtures](results/bench-loc.txt) (237 vs. 696), even though total test and fixture code was about 5% larger.

As the app grows, adding tests at these layers could keep the cost of testing each new feature low. How much the advantage grows depends on how many new tests need the full UI framework.

## Presenter vs. component tests

At 10 tests, the presenter suite ran **1.28× faster**. At 1,000 tests it ran **12× faster** (0.70 s vs. 8.44 s). This is where a separate presenter helps. Teams can check many state combinations directly and use component tests to verify the UI bindings.

The [React benchmark](results/bench-levels.md) compares two ways to check the same five order states. Both paths use the same presenter, inputs, assertions, imports and Vitest/jsdom environment. The component path also mounts the production order view, reads the DOM and unmounts it. This checks that the UI actually reflects the presenter's output.

![React presenter and component test times by suite size](results/bench-levels.svg)

Each point repeats those five cases equally often. Timings include process startup. These results apply to this view and runner. They measure the cost of adding rendering to a presentation check, which neither the full-suite comparison nor the core scaling benchmark isolates.

## Reproduce the reports

Run these commands from the repository root with the workspace dependencies installed.
The timing scripts use Hyperfine 2, a POSIX shell and the same browser dependencies as the test suites.

Run the scripts sequentially so they don't compete for CPU or memory.

```sh
node research/scripts/bench-pairs.mjs &&
node research/scripts/bench-cold.mjs &&
node research/scripts/bench-scale.mjs &&
node research/scripts/bench-levels.mjs &&
node research/scripts/bench-levels-report.mjs &&
node research/scripts/bench-loc.mjs > research/results/bench-loc.txt &&
node research/scripts/bench-stats.mjs research/results/bench-*.json > research/results/bench-stats.txt &&
node research/scripts/bench-compare.mjs > research/results/bench-compare.md
```

Pairs and levels run two warmups and ten measurements per case. Levels alternates which test level runs first in each round. Cold and scale each run one warmup and five measurements. A successful timing command replaces its matching JSON report in [results](results/). Regenerate the statistics and comparison after changing their source reports. Append `--smoke` to a timing command to check the setup without replacing reports. For levels this runs ten tests at each level once. The [previous](results/previous/) folder preserves the five-run pairs report and its statistics. To compare with that run, use `node research/scripts/bench-compare.mjs research/results/previous/bench-pairs.json`.

## What the reports measure

| Report | Contents |
| --- | --- |
| [Comparison](results/bench-compare.md) | Median wall time and peak resident memory, CA speedup and relative memory reduction per framework |
| [Pairs](results/bench-pairs.json) | Domain and core together, then each CA app with both shared suites and each BP app on its own |
| [Cold](results/bench-cold.json) | A fresh test process running one selected file per runner, including startup time. Filesystem caches stay warm. |
| [Scale](results/bench-scale.json) | 1k, 5k and 20k repetitions of the same core order test in temporary Mocha suites |
| [Levels](results/bench-levels.md) | Presenter vs. rendered React view at 10, 100, 500 and 1,000 tests, with [raw measurements](results/bench-levels.json) |
| [LOC](results/bench-loc.txt) | Approximate production, test and fixture lines per package and across apps |
| [Statistics](results/bench-stats.txt) | Sample size, median and mean wall time, coefficient of variation (CV), interquartile range (IQR) and median peak resident memory |

With no arguments, `node research/scripts/bench-stats.mjs` reads only the pairs report. CV is the standard deviation divided by the mean, expressed as a percentage. IQR uses zero-based sorted indices given by rounding 0.75 × n and 0.25 × n down. With ten runs it is the eighth sorted time minus the third. CV and IQR describe timing variability. Measuring test reliability requires recording failures across repeated executions.

Both reports use Hyperfine’s wall-clock and peak resident memory summaries from the same JSON file for each case. Each memory value is the median of per-run peaks in MiB. The comparison uses the full CA command including the shared suites, without subtracting their time or adding individual memory peaks.

The LOC report counts nonblank lines except those starting with `//`, `/*` or `*` after trimming. It skips declarations and generated route trees. The preamble includes imports and helpers before the first test declaration. Combined CA totals count domain and core once.
