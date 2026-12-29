# Production code reuse

Shared code (S) is **555 LOC** across domain (56) and core (499). Counts use cloc 2.12. See the [method](../README.md) and [file breakdown](bench-crr.json).

| Platform | Adapter | Presenters | Glue | UI | BP | CRR | M | CRR excluding UI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| native | 758 | 87 | 357 | 314 | 1266 | 42.3% | 57.7% | 55.6% |
| react | 1168 | 137 | 473 | 558 | 1065 | 32.2% | 67.8% | 47.6% |
| vue | 1075 | 137 | 410 | 528 | 1064 | 34.0% | 66.0% | 50.4% |
| angular | 973 | 66 | 431 | 476 | 891 | 36.3% | 63.7% | 52.8% |
| svelte | 756 | 87 | 290 | 379 | 881 | 42.3% | 57.7% | 59.5% |
| react-native | 1064 | 137 | 357 | 570 | 1072 | 34.3% | 65.7% | 52.9% |

Mean CRR across platforms is **36.9%**.

Counting shared code once gives **6349 LOC** for CA and **6239 LOC** for BP across all six platforms. **R₆ = -1.8%**.
