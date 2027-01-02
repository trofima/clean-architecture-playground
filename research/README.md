# Research

Each topic keeps its methodology in a README, runnable measurements in `scripts/` and generated reports and raw data in `results/`.

| Topic | Question | Reports |
| --- | --- | --- |
| [Tests](tests/README.md) | How do test time, memory, scale and fixture size compare? | [Six platforms](tests/results/bench-compare.md) · [Presenter vs. component](tests/results/bench-levels.md) |
| [Architecture](architecture/README.md) | How much code is shared and how do complexity, dependencies and bundle sizes compare? | [Reuse and migration](architecture/results/bench-crr.md) · [Static analysis](architecture/results/bench-static.md) · [Client bundles](architecture/results/bench-bundle.md) · [Validation migration](architecture/results/bench-validation.md) |
| [Runtime](runtime/README.md) | What does Clean Architecture cost as lists grow, while screens are active and after disposal? | [Q1 Layer costs](runtime/results/bench-layers.md) · [Q2 Store comparison](runtime/results/bench-stores.md) · [Q3 Scaling](runtime/README.md#q3-how-does-performance-scale-with-the-number-of-entities) · [Q4 Memory](runtime/README.md#q4-what-is-the-memory-cost-of-ca) · [Q5 Lifecycle](runtime/results/bench-lifecycle.md) · [Q6 Browser performance](runtime/results/bench-browser.md) |

The test and architecture studies use different line counts. The test study estimates fixture and test size with a simple line filter. The architecture study uses cloc and includes component templates. Use the same study for both sides of a comparison.
