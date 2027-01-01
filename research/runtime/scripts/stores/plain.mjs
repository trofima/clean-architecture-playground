import {initialRows, replaceStatus, selectForm, selectList} from './selectors.mjs'

export function form({record, user}, consume) {
  let order = {...record, user}
  return ({target: {name, value}}) => {
    order = {...order, [name]: value}
    consume(selectForm(order, record))
  }
}

export function list(data, consume) {
  let orders = initialRows(data)
  return saved => {
    orders = replaceStatus(orders, saved)
    consume(selectList(orders, data.records.length))
  }
}
