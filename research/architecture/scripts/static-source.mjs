import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Linter} from 'eslint'
import ts from '@typescript-eslint/parser'
import * as vue from 'vue-eslint-parser'
import * as svelte from 'svelte-eslint-parser'
import {cruise} from 'dependency-cruiser'
import {packages} from './production.mjs'

const linter = new Linter()
const workspace = '@clean-architecture-playground/'
const read = name => readFileSync(join(packages, name), 'utf8')

// Capture original imports before SFC compilation can add helpers or erase types.
function inspect(name) {
  const imports = new Map()
  const implicit = new Set()
  if (/\.svelte(?:\.[jt]s)?$/.test(name)) implicit.add('Svelte component or rune module')
  if (name.endsWith('.vue')) implicit.add('Vue component')
  if (/^svelte-example(-bp)?\/src\/routes\/.*\+\w+.*\.[jt]s$/.test(name)) implicit.add('SvelteKit route')
  function record(node) {
    if (!node.source) return
    const spec = node.source.value
    if (!spec) throw new Error('Nonliteral import in ' + name)
    const symbols = imports.get(spec) ?? new Set()
    for (const item of node.specifiers ?? []) {
      if (node.importKind !== 'type' && item.importKind !== 'type') symbols.add(item.imported?.name ?? item.local?.name)
    }
    imports.set(spec, symbols)
  }
  const labels = new Map()
  const collector = {create: ({sourceCode}) => ({
    'JSXElement, JSXFragment'() { implicit.add('JSX') },
    ArrowFunctionExpression(node) {
      const {line, column} = sourceCode.getTokenBefore(node.body, t => t.value === '=>').loc.start
      const parent = node.parent
      if (parent.type === 'VariableDeclarator' && parent.id.name) labels.set(line + ':' + (column + 1), parent.id.name)
      if (parent.type === 'ReturnStatement') {
        const owner = sourceCode.getAncestors(node).reverse().find(a => a.type === 'VariableDeclarator')
        if (owner?.id.name) labels.set(line + ':' + (column + 1), 'callback returned by ' + owner.id.name)
      }
    },
    ImportDeclaration: record, ImportExpression: record, ExportNamedDeclaration: record, ExportAllDeclaration: record,
  })}
  const parser = name.endsWith('.vue') ? vue : name.endsWith('.svelte') ? svelte : ts
  const messages = linter.verify(read(name), {
    files: ['**/*.*'],
    languageOptions: {parser, parserOptions: {parser: ts, ecmaFeatures: {jsx: true}}},
    plugins: {research: {rules: {imports: collector}}},
    rules: {'research/imports': 'error', complexity: ['warn', {max: 0, variant: 'classic'}]},
  }, {filename: name, allowInlineConfig: false})
  const functions = []
  for (const {message, line, column, ruleId} of messages) {
    if (ruleId !== 'complexity') throw new Error(name + ':' + line + ' ' + message)
    if (/^Class (field initializer|static block) /.test(message)) continue
    const [, label, cc] = message.match(/^(.+) has a complexity of (\d+)/)
    functions.push({label: labels.get(line + ':' + column) ?? label, line, column, cc: Number(cc)})
  }
  return {imports, functions, implicit: [...implicit]}
}

// The public barrels are outside src/. Resolve each named value to its defining module.
const barrels = new Map()
for (const pkg of ['domain', 'core']) {
  const exports = new Map()
  for (const [spec, symbols] of inspect(pkg + '/index.js').imports) {
    for (const symbol of symbols) {
      exports.set(symbol, spec.startsWith('.') ? join(pkg, spec) : barrels.get(spec).get(symbol))
    }
  }
  barrels.set(workspace + pkg, exports)
}

export async function analyze(files) {
  const scripts = files.filter(f => !f.name.endsWith('.html'))
  const names = new Set(scripts.map(f => f.name))
  const {output} = await cruise(scripts.map(f => 'packages/' + f.name), {
    doNotFollow: {path: '.*'}, tsPreCompilationDeps: true, outputType: 'json',
  })
  const graph = new Map(JSON.parse(output).modules.map(m => [m.source, m.dependencies]))
  return scripts.map(({name, loc}) => {
    const {imports, functions, implicit} = inspect(name)
    const deps = graph.get('packages/' + name)
    if (!deps) throw new Error('Missing module ' + name)
    const internal = new Set(), external = new Set()
    const pkg = name.split('/')[0]
    for (const [spec, symbols] of imports) {
      if (spec === './$types' || /\.(css|scss|svg)(\?|$)|\/routeTree\.gen$/.test(spec)) continue
      if (barrels.has(spec)) {
        for (const symbol of symbols) {
          const target = barrels.get(spec).get(symbol)
          if (!names.has(target)) throw new Error('Unknown export ' + symbol + ' in ' + name)
          internal.add(target)
        }
      } else if (/^(\.|@\/|#lib\/|\$lib\/)/.test(spec)) {
        const resolved = deps.find(d => d.module === spec)?.resolved.replace(/^packages\//, '')
        const base = spec.startsWith('.') ? join(name, '..', spec)
          : join(pkg, 'src', spec.replace(/^@\//, '').replace(/^[#$]lib\//, 'lib/'))
        const target = [resolved, base, ...['.ts', '.js', '.tsx', '.jsx', '.vue', '.svelte'].flatMap(ext =>
          [base + ext, base + '/index' + ext])].find(candidate => names.has(candidate))
        if (!target) throw new Error('Unresolved ' + spec + ' in ' + name)
        internal.add(target)
      } else {
        external.add(spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'))
      }
    }
    return {name, loc, functions, implicit, internal: [...internal].sort(), external: [...external].sort()}
  })
}
