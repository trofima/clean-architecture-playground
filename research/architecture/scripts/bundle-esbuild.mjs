import {buildSync} from 'esbuild'
import {dirname, join} from 'node:path'
import {gzip} from './bundle-client.mjs'
import {packages} from './production.mjs'
import {readFileSync} from 'node:fs'

const root = dirname(packages)
const external = ['react', 'react-dom', 'vue', '@angular/*', 'rxjs']

// Union of runtime bindings in the production sources. Keep entry points
// distinct, especially Zod Mini and the optional NgRx RxJS integration.
const entries = [
  ['State', '@borshch/utilities', 'Atom EventEmitter'],
  ['State', 'zustand', 'create'],
  ['State', 'pinia', 'createPinia defineStore'],
  ['State', '@ngrx/signals', 'signalStore withState withComputed withMethods patchState'],
  ['Interop', '@ngrx/signals/rxjs-interop', 'rxMethod'],
  ['Query', '@tanstack/query-core', 'QueryClient'],
  ['Query', '@tanstack/react-query', 'QueryClient QueryClientProvider infiniteQueryOptions queryOptions useInfiniteQuery useMutation useMutationState useQuery useQueryClient'],
  ['Query', '@tanstack/vue-query', 'QueryClient VueQueryPlugin useInfiniteQuery useMutation useQuery useQueryClient'],
  ['Validation', 'valibot', 'array finite integer is isoTimestamp looseObject minValue number object picklist pipe regex safeParse string unknown'],
  ['Validation', 'zod', 'array enum int iso.datetime number object string unknown'],
  ['Validation', 'zod/mini', 'array enum int iso.datetime nonnegative number object pipe refine regex safeParse string unknown'],
]

function sizes(input, external) {
  const bundle = minify => buildSync({
    absWorkingDir: root, ...input, bundle: true, write: false, format: 'esm', platform: 'browser',
    external, minify, define: {__VUE_PROD_DEVTOOLS__: 'false', 'process.env.NODE_ENV': '"production"'},
  }).outputFiles[0].contents
  const raw = bundle(false), min = bundle(true)
  return {raw: raw.length, min: min.length, gzip: gzip(min)}
}

export function slices() {
  const libraries = entries.map(([group, spec, bindings]) => {
    const pkg = spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/')
    const {version} = JSON.parse(readFileSync(join(root, 'node_modules', pkg, 'package.json'), 'utf8'))
    const symbols = bindings.split(' ')
    const names = symbols.filter(s => !s.includes('.'))
    let contents = 'export {' + names.join(',') + '} from "' + spec + '"'
    if (symbols.includes('iso.datetime')) contents += '\nimport {iso} from "' + spec + '"\nexport const datetime = iso.datetime'
    return {group, spec, version, symbols, ...sizes({stdin: {contents, resolveDir: root}}, external)}
  })
  const input = {entryPoints: ['packages/core/index.js']}
  const excluded = ['@borshch/utilities', 'valibot']
  return {external, libraries, core: {excluded, own: sizes(input, excluded), full: sizes(input, [])}}
}
