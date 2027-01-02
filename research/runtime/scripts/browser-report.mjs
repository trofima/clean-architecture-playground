export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function quantile(sorted, p) {
  const pos = (sorted.length - 1) * p
  const i = Math.floor(pos)
  return sorted[i] + (pos - i) * (sorted[Math.ceil(pos)] - sorted[i])
}

const sort = values => values.sort((a, b) => a - b)
const median = values => quantile(sort(values), 0.5)

function distribution(values) {
  const mid = median(values)
  return {median: mid, iqr: quantile(values, 0.75) - quantile(values, 0.25)}
}

export function paired(samples, key) {
  const valid = samples.filter(({ca, bp}) => Number.isFinite(ca[key]) && Number.isFinite(bp[key]))
  const n = valid.length
  if (!n) return {n}
  const deltas = valid.map(({ca, bp}) => ca[key] - bp[key])
  const relative = valid.map(({ca, bp}) => 100 * (ca[key] - bp[key]) / bp[key])
  const random = randomSource(841)
  const boot = n < 5 ? [] : sort(Array.from({length: 5000}, () =>
    median(Array.from({length: n}, () => deltas[Math.floor(random() * n)]))))
  return {n, ca: distribution(valid.map(s => s.ca[key])), bp: distribution(valid.map(s => s.bp[key])),
    delta: median(deltas), percent: relative.every(Number.isFinite) ? median(relative) : null,
    ci: boot.length ? [quantile(boot, 0.025), quantile(boot, 0.975)] : null}
}

export function summarize(samples) {
  return Object.fromEntries(Object.keys(samples[0].ca).filter(key => key !== 'observedKeys')
    .map(key => [key, paired(samples, key)]))
}

const format = value => value == null ? '—' : value.toFixed(2)
const cell = dist => dist ? format(dist.median) + ' (' + format(dist.iqr) + ')' : '—'

function label(key) {
  const page = key.match(/^pagination(Script)?(\d+)$/)
  if (page) return 'Pagination' + (page[1] ? ' JS' : '') + ' at ' + page[2] + ' rows'
  return {timeToList: 'Time to List', startupScript: 'Startup JS', fcp: 'FCP', openOrder: 'Open order',
    openScript: 'Open order JS', typingScript: 'Typing JS (10 keys)', labInp: 'Lab INP',
    clickLatency: 'Click latency', typingLatency: 'Worst key latency'}[key] ?? key
}

export function report({config, groups, chromium, cpu, note}) {
  const lines = ['# Browser runtime', '',
    cpu + ', Chromium ' + chromium + ', ' + config.warmups + (config.warmups === 1 ? ' warmup' : ' warmups') + ' and ' + config.runs +
    ' measured pairs per platform and CPU rate. Pagination up to ' + config.maxRows + ' existing rows.', '',
    'Times in ms, median (IQR). Δ is the median paired CA − BP difference. Negative values favor CA. ' +
    'Only complete pairs contribute. Event Timing can omit fast interactions. ' +
    'See the [method](../browser.md) and [raw measurements](bench-browser.json).', '']
  if (config.runs < 30) lines.push('**Pilot.** Treat these small samples as exploratory. Intervals can be unstable.', '')
  if (note) lines.push(note, '')
  for (const {platform, rate, summary} of groups) {
    lines.push('## ' + platform + ' ×' + rate, '',
      '| Metric | Pairs | CA | BP | Δ ms | Δ % | 95% CI (ms) |',
      '| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const [key, s] of Object.entries(summary))
      lines.push('| ' + [label(key), s.n, cell(s.ca), cell(s.bp), format(s.delta), format(s.percent),
        s.ci?.map(format).join(' to ') ?? '—'].join(' | ') + ' |')
    lines.push('')
  }
  return lines.join('\n')
}
