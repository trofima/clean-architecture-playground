# Test benchmarks

Run these commands from the repository root with the workspace dependencies installed.
The timing scripts use Hyperfine 2, a POSIX shell and the same browser dependencies as the test suites.

## Reproduce the reports

Run the scripts sequentially so they don't compete for CPU or memory.

```sh
node research/scripts/bench-pairs.mjs &&
node research/scripts/bench-cold.mjs &&
node research/scripts/bench-scale.mjs &&
node research/scripts/bench-loc.mjs > research/results/bench-loc.txt &&
node research/scripts/bench-stats.mjs research/results/bench-*.json > research/results/bench-stats.txt &&
node research/scripts/bench-compare.mjs > research/results/bench-compare.md
```

The pairs benchmark runs two warmups and ten measurements per case. Cold and scale each run one warmup and five measurements. A successful timing command replaces its matching JSON report in [results](results/). Regenerate the statistics and comparison after changing their source reports. Append `--smoke` to a timing command to run each case once with test output visible and leave reports unchanged. The [previous](results/previous/) folder preserves the five-run pairs report and its statistics. To compare with that run, use `node research/scripts/bench-compare.mjs research/results/previous/bench-pairs.json`.

## What the reports measure

| Report | Contents |
| --- | --- |
| [Comparison](results/bench-compare.md) | Median wall time and peak resident memory, CA speedup and relative memory reduction per framework |
| [Pairs](results/bench-pairs.json) | Domain and core together, then each CA app with both shared suites and each BP app on its own |
| [Cold](results/bench-cold.json) | A fresh test process running one selected file per runner, including startup time. Filesystem caches stay warm. |
| [Scale](results/bench-scale.json) | 1k, 5k and 20k repetitions of the same core order test in temporary Mocha suites |
| [LOC](results/bench-loc.txt) | Approximate production, test and fixture lines per package and across apps |
| [Statistics](results/bench-stats.txt) | Sample size, median and mean wall time, coefficient of variation (CV), interquartile range (IQR) and median peak resident memory |

With no arguments, `node research/scripts/bench-stats.mjs` reads only the pairs report. CV is the standard deviation divided by the mean, expressed as a percentage. IQR uses zero-based sorted indices given by rounding 0.75 × n and 0.25 × n down. With ten runs it is the eighth sorted time minus the third. CV and IQR describe timing variability. Measuring test reliability requires recording failures across repeated executions.

Both reports use Hyperfine’s wall-clock and peak resident memory summaries from the same JSON file for each case. Each memory value is the median of per-run peaks in MiB. The comparison uses the full CA command including the shared suites, without subtracting their time or adding individual memory peaks.

The LOC report counts nonblank lines except those starting with `//`, `/*` or `*` after trimming. It skips declarations and generated route trees. The preamble includes imports and helpers before the first test declaration. Combined CA totals count domain and core once.
