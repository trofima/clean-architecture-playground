# Research

Each topic keeps its methodology in a README, runnable measurements in `scripts/` and generated reports and raw data in `results/`.

| Topic | Question | Reports |
| --- | --- | --- |
| [Tests](tests/README.md) | How do test time, memory, scale and fixture size compare? | [Six platforms](tests/results/bench-compare.md) · [Presenter vs. component](tests/results/bench-levels.md) |
| [Architecture](architecture/README.md) | How much code is shared and how do complexity, dependencies and bundle sizes compare? | [Reuse and migration](architecture/results/bench-crr.md) · [Static analysis](architecture/results/bench-static.md) · [Client bundles](architecture/results/bench-bundle.md) · [Validation migration](architecture/results/bench-validation.md) |
| [Runtime](runtime/README.md) | How do update time and memory use scale with order count? | [Layer costs](runtime/results/bench-layers.md) · [Store comparison](runtime/results/bench-stores.md) · [Memory and scaling](runtime/results/bench-memory.md) · [Store allocations](runtime/results/bench-allocations.md) · [Retained heap](runtime/results/bench-retained.md) · [Lifecycle](runtime/results/bench-lifecycle.md) |

The test and architecture studies use different line counts. The test study estimates fixture and test size with a simple line filter. The architecture study uses cloc and includes component templates. Use the same study for both sides of a comparison.
