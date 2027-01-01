import {record, user} from '../stores/tasks.mjs'
import {initialRows, replaceStatus, selectForm, selectList} from '../stores/selectors.mjs'

// A worker represents one application. Set up framework roots and shared
// fixtures before measuring the cost of adding independent active instances.
export async function prepare(store, size) {
  const data = size
    ? {user, records: Array.from({length: size}, (_, i) => ({...record, id: String(i)}))}
    : {user, record}
  const initial = () => size ? initialRows(data) : {...record, user}
  const select = size ? rows => selectList(rows, size) : order => selectForm(order, record)
  const change = size ? replaceStatus : (order, {target}) => ({...order, [target.name]: target.value})

  if (store === 'minimal') {
    const {openForm, openList} = await import('../stores/minimal.mjs')
    const open = size ? openList : openForm
    return consume => open(data, consume)
  }
  if (store === 'plain') {
    const adapter = await import('../stores/plain.mjs')
    const create = size ? adapter.list : adapter.form
    return consume => ({update: create(data, consume)})
  }
  if (store === 'zustand') {
    const {createStore} = await import('zustand/vanilla')
    return consume => {
      const api = createStore(set => ({
        value: initial(),
        update: input => set(({value}) => ({value: change(value, input)})),
      }))
      api.subscribe(({value}) => consume(select(value)))
      return {api, update: api.getState().update}
    }
  }
  if (store === 'pinia') {
    const {createPinia, defineStore} = await import('pinia')
    const {computed, shallowRef, watch} = await import('vue')
    const root = createPinia()
    let id = 0
    function setup() {
      const value = shallowRef(initial())
      const output = computed(() => select(value.value))
      function update(input) {
        value.value = change(value.value, input)
      }
      return {value, output, update}
    }
    return consume => {
      const api = defineStore('instance-' + id++, setup)(root)
      watch(() => api.output, consume, {flush: 'sync'})
      return {api, update: api.update}
    }
  }
  if (store === 'ngrx') {
    await import('@angular/compiler')
    const {computed, createEnvironmentInjector, enableProdMode, runInInjectionContext} = await import('@angular/core')
    const {patchState, signalStore, watchState, withComputed, withMethods, withState} = await import('@ngrx/signals')
    enableProdMode()
    const injector = createEnvironmentInjector([], null)
    const Store = signalStore(
      withState(() => ({value: initial()})),
      withComputed(({value}) => ({output: computed(() => select(value()))})),
      withMethods(state => ({
        update(input) {
          patchState(state, {value: change(state.value(), input)})
        },
      })),
    )
    return consume => {
      const api = runInInjectionContext(injector, () => new Store())
      let ready = false
      watchState(api, () => {
        if (ready) consume(api.output())
      }, {injector})
      ready = true
      return {api, update: api.update}
    }
  }
  if (store !== 'ca') throw new Error('Unexpected store ' + store)
  const {makeOrderFacade} = await import('../../../../packages/core/src/order/order-facade.js')
  const {makeOrderListFacade} = await import('../../../../packages/core/src/order-list/order-list-facade.js')
  const {makeOrderController} = await import('../../../../packages/native-example/src/order/controller.js')
  const orderStore = {getOrder: async () => record, listOrders: async () => ({list: data.records, total: size})}
  const userStore = {getUser: async () => user, getUsers: async () => [user]}
  return async consume => {
    if (size) {
      let update
      const orderEvents = {on: (_, handler) => { update = handler }}
      const api = makeOrderListFacade({orderStore, userStore, orderEvents})
      await api.render({pageSize: size})
      api.presentation.subscribe(consume)
      return {api, update}
    }
    const api = makeOrderFacade({orderStore, userStore})
    const controller = makeOrderController(api, record.id)
    await controller.initialize()
    api.presentation.subscribe(consume)
    return {api, controller, update: controller.change}
  }
}
