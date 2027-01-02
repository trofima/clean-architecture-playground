# Browser performance

The [report](results/bench-browser.md) and [raw paired observations](results/bench-browser.json) compare five production web clients with their BP counterparts. Check the run count, CPU rate and pagination depth in the report before interpreting results. Short runs are for checking the experiment.

Run from the root with workspace dependencies and Playwright Chromium installed. Angular may need internet access to inline Google Fonts during the build. Follow the [bundle build isolation rules](../architecture/README.md#client-bundle-size). Keep the machine idle, plugged in and awake. The full run can take hours because every context scrolls through all preceding pages.

```sh
node --test research/runtime/scripts/browser.test.mjs
node research/runtime/scripts/bench-browser.mjs --warmups 1 --runs 5 --cpu 4 --rows 10
node research/runtime/scripts/bench-browser.mjs
```

The last command defaults to 3 discarded warmups and 30 measured pairs per platform at each of ×1 and ×4 CPU, up to 500 existing rows. Options accept one or both rates (`1`, `4`, `1,4`) and a final checkpoint of 10, 50, 100 or 500. Each completed command replaces both result files.

## Workload

The runner builds all clients first. It uses a single headless Chromium process and a fresh isolated context per variant per run. Seeded randomization determines which variant goes first in each sequential pair. The viewport is 1280 × 300 to prevent automatic second-page loads. Service workers are blocked. Playwright serves local assets and API responses from memory, blocking external requests. There is no added network delay, though interception, serialization and request scheduling still cost time. Each of the 1,000 orders has a distinct customer. The real applications determine the requests, caching and transformations.

1. **Startup.** FCP comes from Paint Timing. Time to List starts at navigation and ends one animation frame after the last expected customer name of the first page appears in the DOM. Native and Svelte request five orders, the others ten. Compare within each pair.
2. **Pagination.** Scroll the document to its end for each page. At each checkpoint measure from the scroll command until the next page's last customer appears plus one frame. Validate request offsets and the complete ordered customer list. These timings approximate visual readiness and include frame scheduling. They do not measure display presentation or scroll INP.
3. **Open order.** Scroll back to the top and click the first customer. Measure from the click timestamp until the populated, enabled shipping address input has layout and another frame elapses. The list retains the last checkpoint plus one page before opening. Compare runs at the same depth.
4. **Edit order.** Focus the field, settle for 350 ms, type ten ASCII characters with Playwright's 80 ms key delay and verify the resulting value. No save request is made.

Script metrics use differences in CDP ScriptDuration in milliseconds around each step. They include instrumentation and potentially unrelated application callbacks. Event Timing entries with nonzero interaction IDs are grouped by interaction, taking the longest event per group. Click and typing latency are maxima for those interactions. Lab INP is the maximum across the short scripted session (one click and ten keystrokes). It is a lab proxy, not a population percentile. Chromium's 16 ms reporting floor can hide fast interactions. Missing observations are null. The raw observedKeys count records how many keyboard interactions were reported.

## Interpretation

The report uses only pairs with both observations for each metric. This can bias event metrics toward slower interactions. Inspect the pair counts. IQR is the difference of linearly interpolated quartiles. Absolute and percentage changes are medians of within-pair differences and relative differences, respectively. Relative change is omitted for a zero denominator. The 95% percentile interval uses 5,000 deterministic bootstrap resamples of the paired differences and is omitted below five pairs. Small samples give unstable intervals. Differences reflect the complete implementations, including libraries, caching and rendering choices. They cannot isolate the causal effect of architecture alone.
