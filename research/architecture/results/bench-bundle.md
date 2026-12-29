# Client bundle size

All sizes in KiB (1,024 bytes). Gzip uses level 9 on each file separately. See the [method](../README.md#client-bundle-size) and [exact bytes, exports, versions and chunks](bench-bundle.json).

## A. Selected library exports

Browser ESM with esbuild 0.28.2. Rows are separate builds and can share code. React CA uses query-core behind the HTTP stores for caching and retries.

| Group | Package | Version | Raw | Min | Gzip |
| --- | --- | --- | ---: | ---: | ---: |
| State | @borshch/utilities | 4.3.0 | 9.84 | 8.37 | 2.59 |
| State | zustand | 5.1.0 | 1.65 | 0.59 | 0.38 |
| State | pinia | 3.0.4 | 20.83 | 6.31 | 3.01 |
| State | @ngrx/signals | 22.0.1 | 7.50 | 3.60 | 1.56 |
| Interop | @ngrx/signals/rxjs-interop | 22.0.1 | 2.42 | 1.38 | 0.73 |
| Query | @tanstack/query-core | 5.108.5 | 102.40 | 24.29 | 7.23 |
| Query | @tanstack/react-query | 5.108.5 | 142.25 | 36.63 | 10.81 |
| Query | @tanstack/vue-query | 5.108.5 | 148.09 | 40.00 | 11.68 |
| Validation | valibot | 1.6.0 | 14.66 | 6.60 | 2.01 |
| Validation | zod | 4.6.7 | 176.37 | 88.13 | 25.71 |
| Validation | zod/mini | 4.6.7 | 44.33 | 21.38 | 7.15 |

## B. Core and domain

| Core entry | Raw | Min | Gzip |
| --- | ---: | ---: | ---: |
| Own logic, utilities and Valibot external | 22.96 | 12.61 | 4.11 |
| Full core including dependencies | 46.61 | 26.89 | 8.13 |

## C. Production clients

Initial JS includes the chunks requested when opening the order list. Total JS includes lazy chunks. React Native uses Expo Web.

| Platform | Variant | JS min | JS gzip | Initial JS gzip | CSS gzip | JS + CSS gzip |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| native | CA | 329.72 | 84.37 | 84.37 | 14.50 | 98.87 |
| native | BP | 402.14 | 104.04 | 104.04 | 14.50 | 118.54 |
| react | CA | 593.30 | 185.89 | 166.81 | 38.47 | 224.36 |
| react | BP | 650.56 | 206.03 | 172.22 | 38.47 | 244.50 |
| vue | CA | 541.11 | 135.94 | 114.37 | 2.01 | 137.95 |
| vue | BP | 619.53 | 161.58 | 128.97 | 2.01 | 163.59 |
| angular | CA | 728.40 | 193.46 | 151.53 | 1.67 | 195.12 |
| angular | BP | 797.90 | 214.27 | 169.50 | 1.82 | 216.09 |
| svelte | CA | 431.98 | 125.83 | 121.52 | 33.21 | 159.05 |
| svelte | BP | 497.21 | 144.92 | 140.17 | 33.21 | 178.13 |
| react-native | CA | 1867.05 | 467.58 | 465.23 | 0.00 | 467.58 |
| react-native | BP | 2359.26 | 566.04 | 547.54 | 0.00 | 566.04 |

### Total JS gzip comparison

Negative deltas mean CA is smaller. Estimated core share divides standalone full-core gzip by CA JS gzip. Compression and tree shaking make this an approximation.

| Platform | CA − BP (KiB) | Change vs BP | Estimated core share |
| --- | ---: | ---: | ---: |
| native | -19.67 | -18.91% | 9.64% |
| react | -20.14 | -9.78% | 4.37% |
| vue | -25.64 | -15.87% | 5.98% |
| angular | -20.82 | -9.72% | 4.20% |
| svelte | -19.08 | -13.17% | 6.46% |
| react-native | -98.46 | -17.39% | 1.74% |
