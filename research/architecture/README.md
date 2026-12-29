# Architecture metrics

## Code reuse and migration

The [six-platform report](results/bench-crr.md) compares each Clean Architecture (CA) adapter with the corresponding conventional implementation (BP). The [file breakdown](results/bench-crr.json) records the package path, layer and code lines for every included file.

Run from the repository root with Node.js and cloc (measured with 2.12, available via `brew install cloc`). This regenerates both reports from the working tree.

```sh
node research/architecture/scripts/bench-crr.mjs
```

### Interpretation

Let S be the combined domain and core LOC, A the platform adapter LOC and B the matching BP app LOC. Each platform gets equal weight in the mean CRR. The script rounds only for display.

| Metric | Formula | Meaning |
| --- | --- | --- |
| CRR | S / (S + A) | Share of one CA app supplied by the common packages |
| M | A / (S + A) | Target-specific share if the whole adapter must be rewritten during migration |
| CRR excluding UI | S / (S + presenters + glue) | Reuse after excluding files classified as UI |
| Rₙ | 1 − (S + ΣA) / ΣB | Relative reduction in total LOC across N platforms, counting shared packages once |

M is a size proxy. Actual migrations may reuse adapter code or require changes to shared code. No developer time was measured. A negative Rₙ means the CA implementations together contain more lines. This can happen even with substantial reuse when the adapters alone are nearly as large as the BP apps. Formatting, language and framework conventions also affect physical LOC.

### Counting rules

- Count production JS, JSX, TS, TSX, Vue and Svelte in each package's `src/` and optional `app/`. Include Angular component HTML under `src/app/`. Exclude document shells such as Angular's `src/index.html` and SvelteKit's `src/app.html`. Package-root exports, the dummy backend and third-party dependencies are outside the sample.
- Skip tests, setup, mocks, fixtures, declarations, alternatives, generated route trees, assets and standalone styles. Strip Vue and Svelte style blocks, Angular styles templates, Lit CSS declarations and React Native StyleSheet declarations in temporary copies. These patterns match the current examples. Theme objects, imports, inline style props and style references remain.
- Use cloc's language-specific code counts, excluding blanks and comments. Count each path once, even when two files have identical contents. Only domain and core count as shared. Copied code in separate apps still contributes to each app's size.
- Classify each CA adapter file once. Presenter modules go to presenters. Component templates, JSX/TSX, Vue, Svelte, Angular components, Lit elements and Lit rendering helpers go to UI. React bootstrap and router files go to glue along with controllers, stores, services and other integration code. Mixed files take one label, so the UI split is approximate. Changing labels affects CRR excluding UI but leaves CRR, M and Rₙ unchanged.

## Static analysis

The [paired report](results/bench-static.md) compares domain + core + one adapter with the matching BP application. The [JSON](results/bench-static.json) contains individual functions, internal edges, external imports, cycle paths, package lists and per-comparison Ca, Ce and I.

Use Node 22, 24 or 26+, the installed workspace dependencies (ESLint and the TypeScript, Vue and Svelte parsers), and cloc. Install dependency-cruiser separately in this folder. From the repository root run

```sh
npm ci --prefix research/architecture
node research/architecture/scripts/bench-crr.mjs
node research/architecture/scripts/bench-static.mjs
node --test research/architecture/scripts/static.test.mjs
```

Both analyses call the same production inventory and LOC counter. Angular HTML contributes LOC to its same-stem TypeScript component. Each Vue and Svelte component counts as one module. The shared code appears in every CA comparison, so a shared finding should only be counted once across the repository.

### Complexity

ESLint's classic complexity rule runs with a threshold of zero to retain functions with CC = 1. Count explicit functions, methods and callbacks, excluding implicit class field initializers, static blocks and top-level code. Parser errors stop the run. Template syntax is framework-specific. For example, Svelte's parser exposes inline arrow handlers, while Angular HTML is outside ESLint's function analysis. CC describes the functions visible to these parsers. It does not measure all UI branching.

The median averages both middle observations for even samples. The risk count uses strictly CC > 10. The report lists all ties for the maximum with source locations.

### Coupling and instability

Dependency-cruiser resolves dependencies with TypeScript pre-compilation information. The original ESLint syntax trees identify explicit imports, re-exports and literal dynamic imports, avoiding compiler-injected dependencies. Local aliases and extensionless paths resolve against the production inventory. Named workspace value imports resolve through the public barrels to their defining source modules. Type-only imports count when their targets are in scope. Workspace declaration-only types, generated routes, SvelteKit generated types and assets are outside the graph.

- Ca counts distinct internal modules importing a module. Ce counts distinct internal modules it imports. Every edge contributes once to each total, so their graph means are equal.
- I = Ce / (Ca + Ce). An isolated module has no defined I. It remains in the module count and Ca/Ce summaries. High I indicates predominantly outgoing dependencies. It does not by itself establish poor quality.
- Each simple directed cycle counts once regardless of starting point. Lazy and type-only edges can participate in static cycles without causing runtime initialization failures. Framework routing conventions without explicit imports create no edges.

### Framework dependence

The direct-import metric counts modules with no explicit imports from the framework, UI library, router, state, forms, reactive or query packages listed in [the classifier](scripts/static-metrics.mjs). Type-only framework imports count. General utilities and validation packages are neutral. Unknown packages require classification. The LOC percentage weights each qualifying module by its full production LOC.

The stricter **framework independence** metric excludes any module with a direct framework import, recognized framework syntax or a path to either through the internal graph. It includes these implicit dependencies:

- Svelte components and rune modules by filename (`.svelte`, `.svelte.js`, `.svelte.ts`) and SvelteKit `+` route files under `src/routes/`.
- Vue single-file components and Angular components with attached HTML templates.
- JSX elements and fragments detected by the parser, including automatic JSX runtime usage.

A reverse breadth-first traversal follows all in-scope import edges, including lazy and type-only edges. Cycles count as dependent only if they reach a framework dependency. In the JSON, `framework` lists explicit imports, `implicit` records syntax or file conventions, and `frameworkPath` gives one shortest path to either kind of dependence. A null path means no detected dependence. The case totals use `independent` for this stricter measure and `noDirect` for the original direct-import figures.

This remains a static estimate. For example, Svelte's KitNavigator receives router functions through constructor injection, so the import graph cannot reveal that coupling. The separate boundary test checks domain and core for outward edges and reachable framework dependencies.

Runtime package counts use the union of external names in the included package manifests' `dependencies`, excluding workspace packages and counting shared declarations once. They do not measure installed transitive packages or bundle size.

## Client bundle size

See the [three comparisons](results/bench-bundle.md) and [exact bytes, exports, versions and file inventory](results/bench-bundle.json). Run from the repository root with the workspace dependencies installed, including esbuild, Playwright and its Chromium browser.

```sh
node research/architecture/scripts/bench-bundle.mjs
node --test research/architecture/scripts/bundle.test.mjs
```

The benchmark runs the builds sequentially. Avoid concurrent builds of the same apps. It temporarily moves each previous output into a package-local `.bench-bundle-*/previous` directory and restores it after copying the fresh client output. The reports are written only after all clients pass the startup checks.

### A. Library entry points

The [symbol lists](scripts/bundle-esbuild.mjs) represent the union of production runtime bindings observed across the examples. Update them when imports change. Type-only imports are excluded. The validation rows retain the specific namespace members used, including `iso.datetime`. Native and Svelte BP use Zod, while Angular, Vue, React and React Native BP use Zod Mini. The NgRx RxJS interop helper is measured separately.

Each entry runs through esbuild twice as a browser ESM bundle with production mode and Vue production devtools disabled. React, React DOM, Vue, Angular and RxJS are external. Raw is bundled without minification. Min is the minified output, and gzip compresses that output. Tree shaking, shared dependencies and different features prevent adding the rows together to predict app size.

React CA deliberately uses TanStack Query Core in its [HTTP adapter](../../packages/react-example/src/dependencies/http-order-store.ts) for caching and retries. The other CA clients do not include that query client. This choice contributes to the measured React bundle.

### B. Core and domain

Both runs use `packages/core/index.js` and follow its domain dependencies. The own-logic run keeps imports of utilities and Valibot external. The full run bundles both. These measurements describe the application core, separately from individual libraries.

### C. Production clients

The benchmark uses each web package's `npm run build` and invokes each installed Expo CLI with `export --platform web`. The two Expo exports must have matching chunk names after removing hashes. This measures web delivery only. The inventory includes Vite's dist, Angular's browser directory, SvelteKit's static build and Expo's web dist. It excludes server output, source maps, fonts, images, remote assets and HTML including inline code. CSS embedded in JS remains part of JS.

- Total JS and CSS sum emitted files once each. Min uses the production bytes as emitted. All gzip figures sum independent level-9 gzip streams, in KiB (bytes / 1024).
- Initial JS uses a fresh Chromium context on `/` until network idle, with local files intercepted by Playwright and an empty successful orders response. It includes requested preloads and lazy chunks needed on that visit. Missing local scripts, startup exceptions or a missing orders request fail the run. Different routes, data and prefetching can change the result.
- The delta is CA minus BP, divided by BP for the percentage. Core share uses standalone full-core gzip divided by CA total JS gzip. It is an estimate because production tree shaking, shared compression and chunk boundaries change the marginal cost.

For the recorded run, both Expo Web apps resolved the same shared versions and emitted six matching JS chunk roles. The local installation contained Expo 58.1.2, Expo Router 58.0.35, React Native 0.89.0 and React Native Web 0.21.4. These differ from the versions requested by the manifests. Use the JSON version inventory when comparing future runs.

## Replacing validation dependencies

The [validation experiment](results/bench-validation.md) measures two questions separately. [Raw results](results/bench-validation.json) contain gzip bytes, passing test counts and file-level additions and deletions.

1. **How sensitive is the bundle comparison to the validation library?** Keep the original Valibot CA and compare it with each [BP migration to Valibot](experiments/validation/valibot.patch). All other libraries stay in place. The React form switches from the Zod resolver to the Valibot resolver. This measures the effect of replacing validation in these apps, including the code needed to preserve each app's existing rules. The rules still differ between apps.
2. **How far does a shared validator replacement propagate?** Replace Valibot in domain and core with [custom validation](experiments/validation/custom.patch). Keep their public contracts intact and exercise all six clients. Compare these builds with the original CA builds. This experiment is separate from the Valibot parity comparison.

Run from the repository root with Git, workspace dependencies and Playwright Chromium installed.

```sh
node --test research/architecture/scripts/validation.test.mjs
node research/architecture/scripts/bench-validation.mjs
```

The runner copies tracked working files into a temporary workspace, links installed dependencies and resolves the local domain and core from the copy. It runs all 14 package suites and 12 production builds before and after applying the patches. Each client must reach the orders endpoint in Chromium. It uses the [bundle protocol](#client-bundle-size) and measures a fresh baseline in the same workspace to account for path-sensitive chunking. The recorded versions are Valibot 1.6.0 and Zod 4.6.7. No package install, dependency upgrade or lockfile rewrite is part of the migration.

The separate differential test compares acceptance and parsed output for 75 order inputs against each implementation's own original behavior. It covers extra fields, incorrect types, dates, status values, amounts and blank addresses. The package suites cover additional cases including user records, pages, errors and UI behavior. Passing these checks does not prove equivalence for all inputs.

Changes are Git numstat physical lines, including formatting. Production file counts exclude manifests and tests. UI files are changed TSX, Vue or Svelte components. A schema test that invokes the library directly counts as a changed test file. The same shared change counts once across the six CA clients. One developer maintaining a single app faces a different scope. The two migrations have different targets, and file counts do not measure hours, implementation difficulty or ongoing maintenance of custom code.

In the recorded run, nine baseline JS totals matched the original bundle study byte for byte. The isolated build differed by +9 bytes for Angular CA, +3 bytes for Expo Web BP and +4,114 bytes for Expo Web CA. Both isolated baseline runs reproduced those differences. Use the paired results within this experiment for deltas, particularly for Expo Web. The benchmark gives each app a private Vite cache. If Vite reloads the browser while optimizing a new import and interrupts the suite, the runner logs the reload and reruns that entire suite once.
