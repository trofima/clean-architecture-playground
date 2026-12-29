# Replacing validation dependencies

[Method and limitations](../README.md#replacing-validation-dependencies) · [File changes, test counts and exact bytes](bench-validation.json)

## Validation parity

Total production JS in KiB, gzip level 9 per file. The original CA uses Valibot. Original BP uses Zod or Zod Mini. The parity comparison keeps CA unchanged and migrates BP to Valibot. Both percentage columns use the corresponding BP size as denominator. The last two columns measure the change within each app.

| Platform | CA original | BP original | BP Valibot | CA custom | Original CA vs BP | Both Valibot CA vs BP | BP change | CA change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| native | 84.37 | 104.04 | 82.58 | 82.66 | -18.91% | 2.17% | -21.46 | -1.71 |
| react | 185.89 | 206.03 | 201.42 | 184.32 | -9.78% | -7.71% | -4.61 | -1.57 |
| vue | 135.94 | 161.58 | 157.30 | 134.31 | -15.87% | -13.58% | -4.28 | -1.63 |
| angular | 193.46 | 214.27 | 209.50 | 191.42 | -9.71% | -7.65% | -4.77 | -2.04 |
| svelte | 125.83 | 144.92 | 123.58 | 124.20 | -13.17% | 1.82% | -21.34 | -1.63 |
| react-native | 471.60 | 566.05 | 492.97 | 452.67 | -16.69% | -4.34% | -73.07 | -18.93 |

With equal weight per platform, the mean CA reduction changes from **14.02%** to **4.88%**. CA has smaller JS in **4 of 6** pairs with Valibot on both sides. Remaining differences also reflect the choice of query, state, form and UI libraries.

## Initial JS

Gzip KiB requested on the first order-list visit. The parity comparison uses the original CA and migrated BP.

| Platform | CA original | BP original | BP Valibot | CA custom | Both Valibot CA vs BP |
| --- | ---: | ---: | ---: | ---: | ---: |
| native | 84.37 | 104.04 | 82.58 | 82.66 | 2.17% |
| react | 166.81 | 172.22 | 168.05 | 165.24 | -0.74% |
| vue | 114.37 | 128.97 | 124.69 | 112.74 | -8.28% |
| angular | 151.54 | 169.49 | 164.72 | 149.50 | -8.00% |
| svelte | 121.52 | 140.17 | 118.83 | 119.89 | 2.27% |
| react-native | 469.24 | 547.55 | 474.47 | 450.31 | -1.10% |

## Migration scope

The CA experiment replaces Valibot with custom checks in domain and core once. The BP experiment moves six apps to Valibot. The targets differ, so these counts describe the two patches and cannot establish a migration effort ratio.

| Scope | Production files | Lines added | Lines deleted | UI files | Test files | Manifests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CA shared | 5 | 37 | 47 | 0 | 0 | 2 |
| CA adapters | 0 | 0 | 0 | 0 | 0 | 0 |
| native BP | 1 | 23 | 23 | 0 | 0 | 1 |
| react BP | 3 | 37 | 30 | 1 | 0 | 1 |
| vue BP | 3 | 42 | 46 | 1 | 1 | 1 |
| angular BP | 2 | 36 | 30 | 0 | 0 | 1 |
| svelte BP | 1 | 34 | 28 | 0 | 0 | 1 |
| react-native BP | 3 | 46 | 47 | 1 | 0 | 1 |
| All BP apps | 13 | 218 | 204 | 3 | 1 | 6 |

## Regression checks

1516 tests passed before and 1516 after across 14 package suites. Domain and core each count once. All twelve clients built and requested the orders endpoint in both runs. The Vue schema tests use the new validator API and retain the original expectations.

| Package | Before | After |
| --- | ---: | ---: |
| domain | 18 | 18 |
| core | 297 | 297 |
| native-example | 90 | 90 |
| native-example-bp | 210 | 210 |
| react-example | 70 | 70 |
| react-example-bp | 64 | 64 |
| vue-example | 68 | 68 |
| vue-example-bp | 139 | 139 |
| angular-example | 79 | 79 |
| angular-example-bp | 99 | 99 |
| svelte-example | 88 | 88 |
| svelte-example-bp | 219 | 219 |
| react-native-example | 46 | 46 |
| react-native-example-bp | 29 | 29 |
