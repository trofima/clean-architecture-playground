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
