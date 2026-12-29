# Static architecture comparison

Each CA row includes domain and core. BP is the corresponding standalone app. See the [method](../README.md#static-analysis) and [module and function data](bench-static.json).

## Cyclomatic complexity

| Platform | Variant | Functions | Mean CC | Median CC | Max CC | CC > 10 | Highest CC |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| native | CA | 233 | 1.79 | 1 | 15 | 1 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| native | BP | 169 | 1.91 | 1 | 12 | 1 | Private async method #load (native-example-bp/src/order-list/order-list-controller.ts:125) |
| react | CA | 246 | 1.81 | 1 | 15 | 2 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| react | BP | 126 | 1.94 | 1 | 21 | 2 | OrderListPage (react-example-bp/src/orders/order-list/OrderListPage.tsx:36) |
| vue | CA | 202 | 1.88 | 1 | 15 | 1 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| vue | BP | 117 | 1.82 | 1 | 11 | 1 | requestJson (vue-example-bp/src/orders/data-access/orders-api.ts:43) |
| angular | CA | 212 | 1.81 | 1 | 15 | 1 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| angular | BP | 108 | 1.63 | 1 | 6 | 0 | toApiError (angular-example-bp/src/app/orders/data-access/orders-api.ts:71)<br>Private async method #save (angular-example-bp/src/app/orders/order-detail/order-detail.ts:121) |
| svelte | CA | 218 | 1.81 | 1 | 15 | 1 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| svelte | BP | 119 | 1.77 | 1 | 10 | 0 | requestJson (svelte-example-bp/src/lib/api/request.ts:16) |
| react-native | CA | 217 | 1.89 | 1 | 15 | 3 | callback returned by makeUpdateOrderList (core/src/order-list/use-cases/update-order-list.js:11) |
| react-native | BP | 115 | 1.87 | 1 | 21 | 2 | OrderListScreen (react-native-example-bp/src/orders/order-list/OrderListScreen.tsx:12) |

## Internal dependencies

Ca and Ce are shown as mean / median. Isolated modules are excluded from the instability statistics.

| Platform | Variant | Modules | Ca | Ce | Mean I | Median I | Isolated | Cycles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| native | CA | 52 | 1.83 / 1 | 1.83 / 1 | 0.41 | 0.50 | 0 | 0 |
| native | BP | 20 | 2.05 / 1.5 | 2.05 / 1.5 | 0.38 | 0.39 | 0 | 0 |
| react | CA | 55 | 2.00 / 1 | 2.00 / 1 | 0.43 | 0.50 | 0 | 0 |
| react | BP | 19 | 1.47 / 1 | 1.47 / 1 | 0.47 | 0.45 | 1 | 0 |
| vue | CA | 55 | 1.93 / 1 | 1.93 / 1 | 0.43 | 0.50 | 0 | 0 |
| vue | BP | 15 | 2.07 / 2 | 2.07 / 1 | 0.38 | 0.40 | 0 | 2 |
| angular | CA | 55 | 1.78 / 1 | 1.78 / 1 | 0.42 | 0.50 | 0 | 0 |
| angular | BP | 19 | 1.63 / 1 | 1.63 / 1 | 0.41 | 0.50 | 0 | 0 |
| svelte | CA | 57 | 1.68 / 1 | 1.68 / 1 | 0.40 | 0.50 | 2 | 0 |
| svelte | BP | 25 | 1.88 / 1 | 1.88 / 1 | 0.42 | 0.43 | 2 | 0 |
| react-native | CA | 58 | 1.98 / 1 | 1.98 / 1 | 0.44 | 0.50 | 0 | 0 |
| react-native | BP | 18 | 1.83 / 1 | 1.83 / 1 | 0.50 | 0.50 | 0 | 0 |

## Framework independence

A qualifying module neither uses a detected framework feature nor reaches one through internal imports. The JSON records one shortest path to framework use for each excluded module.

| Platform | Variant | Independent modules | Independent LOC |
| --- | --- | ---: | ---: |
| native | CA | 42/52 (80.8%) | 914/1313 (69.6%) |
| native | BP | 9/20 (45.0%) | 362/1266 (28.6%) |
| react | CA | 35/55 (63.6%) | 755/1723 (43.8%) |
| react | BP | 4/19 (21.1%) | 156/1065 (14.6%) |
| vue | CA | 38/55 (69.1%) | 820/1630 (50.3%) |
| vue | BP | 4/15 (26.7%) | 196/1064 (18.4%) |
| angular | CA | 35/55 (63.6%) | 678/1528 (44.4%) |
| angular | BP | 2/19 (10.5%) | 65/891 (7.3%) |
| svelte | CA | 41/57 (71.9%) | 871/1311 (66.4%) |
| svelte | BP | 5/25 (20.0%) | 155/881 (17.6%) |
| react-native | CA | 34/58 (58.6%) | 719/1619 (44.4%) |
| react-native | BP | 3/18 (16.7%) | 99/1072 (9.2%) |

## Direct framework imports

Shares count modules without direct framework imports and the LOC in those modules. A module can still depend indirectly on a framework.

| Platform | Variant | Modules without direct framework imports | LOC without direct framework imports | External runtime packages |
| --- | --- | ---: | ---: | ---: |
| native | CA | 43/52 (82.7%) | 941/1313 (71.7%) | 4 |
| native | BP | 10/20 (50.0%) | 381/1266 (30.1%) | 5 |
| react | CA | 35/55 (63.6%) | 755/1723 (43.8%) | 10 |
| react | BP | 4/19 (21.1%) | 156/1065 (14.6%) | 12 |
| vue | CA | 38/55 (69.1%) | 820/1630 (50.3%) | 8 |
| vue | BP | 4/15 (26.7%) | 196/1064 (18.4%) | 10 |
| angular | CA | 35/55 (63.6%) | 678/1528 (44.4%) | 12 |
| angular | BP | 2/19 (10.5%) | 65/891 (7.3%) | 12 |
| svelte | CA | 48/57 (84.2%) | 956/1311 (72.9%) | 7 |
| svelte | BP | 10/25 (40.0%) | 276/881 (31.3%) | 6 |
| react-native | CA | 40/58 (69.0%) | 827/1619 (51.1%) | 15 |
| react-native | BP | 5/18 (27.8%) | 194/1072 (18.1%) | 17 |
