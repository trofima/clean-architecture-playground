import {sizes} from '../paths.mjs'
import {paths as storePaths, stores} from '../stores/tasks.mjs'

export const liveCases = [0, ...sizes].flatMap(size => {
  const max = size ? Math.min(1000, 500000 / size) : 10000
  const counts = size ? [1, max / 2, max] : [1, 100, 1000, max]
  return stores.map(store => ({store, size, counts}))
})

export const storeCases = storePaths.map(path => {
  const [, workload] = path.split('-')
  const operations = workload === 'typing' ? 2000 : Math.min(100000, 10000000 / (Number(workload) || 1))
  return {kind: 'store', path, workload, operations, warmup: Math.max(operations / 5, workload === 'typing' ? 400 : 2000)}
})

export const forms = ['entity', 'direct', 'emptyFacade', 'loadedFacade', 'controller', 'directUI', 'controllerUI']
export const lists = ['direct', 'controller', 'controllerUI']
export const edits = ['direct', 'atom', 'controller', 'directUI', 'controllerUI']
export const cases = [
  ...forms.map(path => ({kind: 'form', path, counts: [1, 100, 1000, 10000]})),
  ...sizes.flatMap(size => lists.map(path => {
    const count = Math.min(1000, 100000 / size)
    return {kind: 'list', path, size, counts: [1, count / 2, count]}
  })),
  ...edits.map(path => ({kind: 'edit', path, operations: 100000})),
]
