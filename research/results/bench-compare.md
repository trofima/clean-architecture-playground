# Test suite performance

Medians across 10 measured runs per case. CA includes domain and core tests. BP runs the app suite alone.

| Framework | CA (ms) | BP (ms) | CA speedup | CA peak RSS (MiB) | BP peak RSS (MiB) | CA RAM reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Native | 970.8 | 5630.4 | 5.80× | 118.0 | 372.9 | 68.4% |
| React | 1822.6 | 2851.2 | 1.56× | 215.0 | 303.2 | 29.1% |
| Vue | 1480.9 | 5264.8 | 3.56× | 167.2 | 573.9 | 70.9% |
| Angular | 2939.7 | 3440.8 | 1.17× | 589.0 | 619.8 | 5.0% |
| Svelte | 2652.4 | 4484.1 | 1.69× | 401.5 | 603.2 | 33.4% |
| React Native | 1948.4 | 3356.5 | 1.72× | 235.2 | 382.5 | 38.5% |

Speedup divides BP time by CA time. RAM reduction is relative to BP. Both use unrounded medians.
Peak RSS is the peak resident memory Hyperfine recorded for each run. These figures describe the tested suites and their runners.
