import {createPinia, defineStore} from 'pinia'
import {computed, shallowRef, watch} from 'vue'
import {initialRows, replaceStatus, selectForm, selectList} from './selectors.mjs'

function connect(useStore, consume) {
  const store = useStore(createPinia())
  watch(() => store.output, consume, {flush: 'sync'})
  return store.update
}

export function form({record, user}, consume) {
  return connect(defineStore('form', () => {
    const order = shallowRef({...record, user})
    const output = computed(() => selectForm(order.value, record))
    function update({target: {name, value}}) {
      order.value = {...order.value, [name]: value}
    }
    return {order, output, update}
  }), consume)
}

export function list(data, consume) {
  return connect(defineStore('list', () => {
    const orders = shallowRef(initialRows(data))
    const output = computed(() => selectList(orders.value, data.records.length))
    function update(saved) {
      orders.value = replaceStatus(orders.value, saved)
    }
    return {orders, output, update}
  }), consume)
}
