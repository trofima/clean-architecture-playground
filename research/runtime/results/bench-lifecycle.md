# Does order state remain reachable after teardown?

[Method](../lifecycle.md) · [Raw measurements](bench-lifecycle.json) · [Worker](../scripts/lifecycle/worker.mjs)

Across ten processes per scenario, **0 of 38,000 sampled objects remained reachable through the probes at the final checkpoint**. Every process detected a deliberately retained event listener and observed its collection after removal.

| Scenario | Cycles per run | Objects sampled across runs | Peak survivors at any check in one run | Final survivors across runs |
| --- | ---: | ---: | ---: | ---: |
| Edit and dispose | 10000 | 3000 | 0 | 0 |
| Pending order load | 10000 | 3000 | 0 | 0 |
| Pending save | 10000 | 3000 | 0 | 0 |
| List and dispose | 10000 | 5000 | 0 | 0 |
| Pending list load | 10000 | 4000 | 0 | 0 |
| Open list refresh | 100000 | 20000 | 0 | 0 |

All lifecycle assertions passed. Pending reads received an abort signal. Each late save emitted one event without closing the screen. Each disposed list released its event subscription.

## Post-GC heap in KiB

Each column shows the median across ten fresh Node processes. The final column takes the median of within-process changes. Start follows 2000 warm-up cycles.

| Scenario | Start | 1k | 2k | 5k | 10k | 5k to 10k change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Edit and dispose | 5790.4 | 5769.0 | 5703.1 | 5743.1 | 5728.8 | -14.3 |
| Pending order load | 5678.7 | 5670.4 | 5668.6 | 5668.8 | 5662.4 | -6.4 |
| Pending save | 5774.6 | 5696.0 | 5722.4 | 5724.7 | 5715.9 | -9.1 |
| List and dispose | 5876.1 | 5812.9 | 5821.8 | 5829.2 | 5818.4 | -10.8 |
| Pending list load | 5732.1 | 5690.6 | 5703.3 | 5706.5 | 5695.4 | -11.0 |
| Open list refresh | 5854.8 | 5735.3 | 5738.3 | 5745.2 | 5796.6 | 51.4 |

### Extended refresh of one open list

| 10k | 20k | 40k | 50k | 60k | 80k | 100k | 50k to 100k change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5796.6 | 5799.8 | 5822.9 | 5825.0 | 5815.3 | 5817.7 | 5821.1 | -3.2 |

The current list remains live throughout. Probes track replaced rows and their cached Angular presentation objects. Heap totals include engine and benchmark overhead. Collection of sampled objects cannot rule out leaks elsewhere or during requests that never settle.

Node v26.12.1, V8 14.6.202.34-node.40, Apple M3 Pro, darwin 25.6.0 arm64. Source `f009813d341bd25f972634a72af782642d659472` with clean packages.
