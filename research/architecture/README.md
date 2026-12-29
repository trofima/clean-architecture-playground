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
