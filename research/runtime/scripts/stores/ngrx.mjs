import '@angular/compiler'
import {computed, createEnvironmentInjector, enableProdMode} from '@angular/core'
import {patchState, signalStore, watchState, withComputed, withMethods, withState} from '@ngrx/signals'
import {initialRows, replaceStatus, selectForm, selectList} from './selectors.mjs'

enableProdMode()
function connect(Store, consume) {
  const injector = createEnvironmentInjector([Store], null)
  const store = injector.get(Store)
  // watchState delivers the initial state immediately on registration.
  let ready = false
  watchState(store, () => {
    if (ready) consume(store.output())
  }, {injector})
  ready = true
  return store.update
}

export function form({record, user}, consume) {
  return connect(signalStore(
    withState({order: {...record, user}}),
    withComputed(({order}) => ({output: computed(() => selectForm(order(), record))})),
    withMethods(store => ({
      update({target: {name, value}}) {
        patchState(store, {order: {...store.order(), [name]: value}})
      },
    })),
  ), consume)
}

export function list(data, consume) {
  return connect(signalStore(
    withState({orders: initialRows(data)}),
    withComputed(({orders}) => ({output: computed(() => selectList(orders(), data.records.length))})),
    withMethods(store => ({
      update(saved) {
        patchState(store, {orders: replaceStatus(store.orders(), saved)})
      },
    })),
  ), consume)
}
