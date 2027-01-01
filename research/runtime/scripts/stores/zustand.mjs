import {createStore} from 'zustand/vanilla'
import {initialRows, replaceStatus, selectForm, selectList} from './selectors.mjs'

export function form({record, user}, consume) {
  const store = createStore(set => ({
    order: {...record, user},
    change: ({target: {name, value}}) => set(({order}) => ({order: {...order, [name]: value}})),
  }))
  store.subscribe(({order}) => consume(selectForm(order, record)))
  return store.getState().change
}

export function list(data, consume) {
  const store = createStore(set => ({
    orders: initialRows(data),
    update: saved => set(({orders}) => ({orders: replaceStatus(orders, saved)})),
  }))
  store.subscribe(({orders}) => consume(selectList(orders, data.records.length)))
  return store.getState().update
}
