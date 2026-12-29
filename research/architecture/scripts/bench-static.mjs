import {coupling, distribution, frameworkImports, frameworkPaths} from './static-metrics.mjs'
import {measure, packages, platforms, results} from './production.mjs'
import {analyze} from './static-source.mjs'
import {join} from 'node:path'
import {readFileSync, writeFileSync} from 'node:fs'

process.chdir(join(packages, '..'))
const {files, cloc} = measure()
const modules = await analyze(files)

for (const file of files.filter(f => f.name.endsWith('.html'))) {
  const owner = modules.find(m => m.name === file.name.replace(/\.html$/, '.ts'))
  if (!owner) throw new Error('Missing component for ' + file.name)
  owner.template = file.name
  owner.implicit.push('Angular template')
  owner.loc += file.loc
}
for (const m of modules) m.framework = frameworkImports(m.external)

const paths = frameworkPaths(modules)
for (const m of modules) m.frameworkPath = paths.get(m.name) ?? null

function dependencies(pkg) {
  const manifest = JSON.parse(readFileSync(join(packages, pkg, 'package.json'), 'utf8'))
  return Object.keys(manifest.dependencies ?? {}).filter(dep => !dep.startsWith('@clean-architecture-playground/'))
}

function compare(platform, variant) {
  const pkg = platform + '-example' + (variant === 'BP' ? '-bp' : '')
  const included = variant === 'CA' ? ['domain', 'core', pkg] : [pkg]
  const selected = modules.filter(m => included.includes(m.name.split('/')[0]))
  const functions = selected.flatMap(m => m.functions.map(f => ({...f, name: m.name})))
  const cc = functions.map(f => f.cc)
  const max = Math.max(...cc)
  const noDirect = selected.filter(m => !m.framework.length)
  const independent = selected.filter(m => !m.frameworkPath)
  const loc = group => group.reduce((n, m) => n + m.loc, 0)
  return {
    platform, variant,
    complexity: {count: cc.length, ...distribution(cc), max, over10: cc.filter(x => x > 10).length,
      hardest: functions.filter(f => f.cc === max)},
    graph: coupling(selected),
    noDirect: {modules: noDirect.length, loc: loc(noDirect)},
    independent: {modules: independent.length, loc: loc(independent), totalLoc: loc(selected)},
    runtime: [...new Set(included.flatMap(dependencies))].sort(),
  }
}

const cases = platforms.flatMap(p => ['CA', 'BP'].map(v => compare(p, v)))
const fixed = x => x == null ? '—' : x.toFixed(2)
const share = (n, total) => n + '/' + total + ' (' + (100 * n / total).toFixed(1) + '%)'
function rows(cells) {
  return cases.map(c => '| ' + [c.platform, c.variant, ...cells(c)].join(' | ') + ' |').join('\n')
}

const report = `# Static architecture comparison

Each CA row includes domain and core. BP is the corresponding standalone app. See the [method](../README.md#static-analysis) and [module and function data](bench-static.json).

## Cyclomatic complexity

| Platform | Variant | Functions | Mean CC | Median CC | Max CC | CC > 10 | Highest CC |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
${rows(({complexity: c}) => {
    const names = c.hardest.map(f => f.label + ' (' + f.name + ':' + f.line + ')')
    return [c.count, fixed(c.mean), c.median, c.max, c.over10, names.join('<br>')]
  })}

## Internal dependencies

Ca and Ce are shown as mean / median. Isolated modules are excluded from the instability statistics.

| Platform | Variant | Modules | Ca | Ce | Mean I | Median I | Isolated | Cycles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${rows(({graph: g}) => [g.metrics.length, fixed(g.ca.mean) + ' / ' + g.ca.median, fixed(g.ce.mean) + ' / ' + g.ce.median,
    fixed(g.instability.mean), fixed(g.instability.median), g.isolated, g.cycles.length])}

## Framework independence

A qualifying module neither uses a detected framework feature nor reaches one through internal imports. The JSON records one shortest path to framework use for each excluded module.

| Platform | Variant | Independent modules | Independent LOC |
| --- | --- | ---: | ---: |
${rows(({independent: i, graph}) => [share(i.modules, graph.metrics.length), share(i.loc, i.totalLoc)])}

## Direct framework imports

Shares count modules without direct framework imports and the LOC in those modules. A module can still depend indirectly on a framework.

| Platform | Variant | Modules without direct framework imports | LOC without direct framework imports | External runtime packages |
| --- | --- | ---: | ---: | ---: |
${rows(({noDirect: d, independent: i, graph, runtime}) => [share(d.modules, graph.metrics.length), share(d.loc, i.totalLoc), runtime.length])}
`
writeFileSync(join(results, 'bench-static.json'), JSON.stringify({cloc, modules, cases}, null, 2) + '\n')
writeFileSync(join(results, 'bench-static.md'), report)
process.stdout.write(report)
