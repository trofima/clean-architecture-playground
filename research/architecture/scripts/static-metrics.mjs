// Validation and general utility libraries are framework-neutral. Review new
// imports explicitly so new UI dependencies cannot silently change the metric.
const neutral = new Set(['valibot', 'zod', '@borshch/utilities'])
const framework = /^(?:@(?:angular|awesome\.me|expo|hookform|lit|mantine|ngrx|primeuix|sveltejs|tanstack|vueuse)\/|(?:react|vue|expo|flowbite|lucide)(?:-|$)|(?:lit|pinia|primevue|rxjs|svelte|vee-validate|zustand|\$app)$)/

export function frameworkImports(external) {
  return external.filter(pkg => {
    if (neutral.has(pkg)) return false
    if (!framework.test(pkg)) throw new Error('Unclassified external dependency ' + pkg)
    return true
  })
}

// A reverse breadth-first traversal records one shortest path to framework use.
// Each module enters the queue once, including when its import graph is cyclic.
export function frameworkPaths(modules) {
  const importers = new Map(modules.map(m => [m.name, []]))
  const paths = new Map()
  const queue = []
  for (const m of modules) {
    for (const target of m.internal) importers.get(target).push(m.name)
    if (m.framework.length || m.implicit.length) {
      paths.set(m.name, [m.name])
      queue.push(m.name)
    }
  }
  for (const name of queue) {
    for (const importer of importers.get(name)) {
      if (paths.has(importer)) continue
      paths.set(importer, [importer, ...paths.get(name)])
      queue.push(importer)
    }
  }
  return paths
}

export function distribution(values) {
  if (!values.length) return {mean: null, median: null}
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  return {mean: sorted.reduce((a, b) => a + b, 0) / sorted.length, median}
}

// Enumerate simple directed cycles once, starting at their smallest path.
function cycles(edges) {
  const found = []
  for (const start of edges.keys()) {
    const path = new Set([start])
    function visit(name) {
      for (const next of edges.get(name)) {
        if (next === start) found.push([...path])
        else if (next > start && !path.has(next)) {
          path.add(next)
          visit(next)
          path.delete(next)
        }
      }
    }
    visit(start)
  }
  return found
}

export function coupling(modules) {
  const edges = new Map(modules.map(m => [m.name, new Set(m.internal)]))
  const incoming = new Map(modules.map(m => [m.name, 0]))
  for (const targets of edges.values()) {
    for (const target of targets) {
      if (!edges.has(target)) throw new Error('Dependency outside comparison: ' + target)
      incoming.set(target, incoming.get(target) + 1)
    }
  }
  const metrics = modules.map(({name}) => {
    const ca = incoming.get(name), ce = edges.get(name).size
    return {name, ca, ce, i: ca + ce ? ce / (ca + ce) : null}
  })
  const connected = metrics.filter(m => m.i !== null)
  return {
    metrics, cycles: cycles(edges), isolated: metrics.length - connected.length,
    ca: distribution(metrics.map(m => m.ca)), ce: distribution(metrics.map(m => m.ce)),
    instability: distribution(connected.map(m => m.i)),
  }
}
