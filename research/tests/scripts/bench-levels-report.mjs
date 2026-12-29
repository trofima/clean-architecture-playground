import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {levelResults} from './level-results.mjs'

const path = ext => join(import.meta.dirname, '../results/bench-levels.' + ext)
const data = JSON.parse(readFileSync(path('json'), 'utf8'))
const results = levelResults(data)
const series = level => results.filter(r => r.level === level).map(({count, summary}) => ({
  count, ...summary.time_wall_clock, mib: summary.memory_peak_resident.median / 2 ** 20,
}))
const unit = series('unit')
const component = series('component')
const ms = seconds => (seconds * 1000).toFixed(1)
const time = r => `${ms(r.median)} (${ms(r.q3 - r.q1)})`
const rows = unit.map((u, i) => {
  const c = component[i]
  return `| ${u.count} | ${time(u)} | ${time(c)} | ${(c.median / u.median).toFixed(2)}× | ${u.mib.toFixed(1)} | ${c.mib.toFixed(1)} |`
})
const extra = series => (series.at(-1).median - series[0].median) * 100 / (series.at(-1).count - series[0].count)

writeFileSync(path('md'), `# React presenter and component tests

![Median wall time by test count, with vertical bars spanning the middle half of runs](bench-levels.svg)

Wall times are medians in milliseconds, with the interquartile range in parentheses. Peak RSS is the median peak resident memory in MiB. Speedup divides component time by unit time.

| Tests | Unit ms (IQR) | Component ms (IQR) | Unit speedup | Unit MiB | Component MiB |
| ---: | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

From ${unit[0].count} to ${unit.at(-1).count} tests, the change in median wall time per 100 additional cases averaged **${ms(extra(unit))} ms for unit tests** and **${ms(extra(component))} ms for component tests**. This endpoint estimate includes run-to-run noise, especially when startup accounts for most of the time.

## What the comparison covers

- Both levels run the [same five inputs](../../../packages/react-example/bench/order.test.tsx) equally often. They check Save availability for unchanged and modified orders, disabled editing during save, a missing address and a load failure.
- Both start a fresh Vitest process with jsdom, load the same dependencies and call the production presenter. Unit tests read the view model. Component tests also mount the full React order view with Mantine, check the DOM and unmount after each case.
- Each size uses ${data.warmups} warmups and ${data.runs} measured rounds per level. The first level alternates each round. [Raw measurements](bench-levels.json) include process startup and cleanup.
- These are repetitions of five checks in one application. The component path also checks UI bindings. Neither path exercises user interactions or real network requests. The ratio depends on the view, test count and runner.
`)

// Linear axes start at zero. Place each point at its actual test count.
const max = Math.max(...results.map(r => r.summary.time_wall_clock.q3))
const step = Math.ceil(max / 5)
const x = n => 70 + 650 * n / Math.max(...data.sizes)
const y = seconds => 346 - 250 * seconds / (step * 5)
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 410" font-family="system-ui, sans-serif" font-size="14" fill="#183047">',
  '<title>React test suite wall time in seconds</title>',
  '<rect width="800" height="410" fill="white"/>',
  '<text x="34" y="34" font-size="21" font-weight="bold">React test suite time (seconds)</text>',
  '<text x="34" y="61">Median and middle 50% of runs</text>',
]
for (let i = 0; i <= 5; i++) {
  const pos = y(i * step)
  svg.push(`<path d="M70 ${pos}H740" stroke="#dce4ea"/><text x="56" y="${pos + 5}" text-anchor="end">${step * i}</text>`)
}
for (const n of data.sizes)
  svg.push(`<text x="${x(n)}" y="369" text-anchor="middle">${n}</text>`)
svg.push('<text x="395" y="397" text-anchor="middle">Tests per process</text>')
for (const [points, color, label, start] of [[component, '#ab4616', 'Component', 460], [unit, '#006c78', 'Unit', 625]]) {
  svg.push(`<text x="${start}" y="60" font-weight="bold" fill="${color}">● ${label}</text>`)
  svg.push(`<polyline points="${points.map(p => x(p.count) + ',' + y(p.median)).join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>`)
  for (const p of points) {
    const cx = x(p.count)
    svg.push(`<path d="M${cx} ${y(p.q1)}V${y(p.q3)}" stroke="${color}" stroke-width="8" opacity=".4"/>`)
    svg.push(`<circle cx="${cx}" cy="${y(p.median)}" r="4" fill="${color}"/>`)
  }
}
writeFileSync(path('svg'), [...svg, '</svg>'].join('\n') + '\n')
