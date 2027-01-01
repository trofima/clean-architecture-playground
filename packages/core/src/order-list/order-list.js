import * as v from 'valibot'
import {OrderRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../errors/input-error.js'
import {OrderPage} from '../dependencies/order-store/order-page.js'

export const OrderList = {
  make: ({limit = defaultLimit} = {}) => {
    if (!v.is(pageSizeSchema, limit)) throw new InputError('Page size must be a positive integer', {code: 'invalid-page-size'})
    return {loading: undefined, error: undefined, list: [], offset: 0, limit, total: 0}
  },

  getNextPageQuery: ({offset, limit}) => ({offset, limit}),

  getRefreshQuery: ({offset, limit}) => ({offset: 0, limit: Math.max(offset, limit)}),

  // Refreshing a list that shows no orders loads it anew
  startLoading: (orderList, {refresh = false} = {}) => ({
    ...orderList,
    loading: refresh ? (OrderList.hasOrders(orderList) ? 'refresh' : 'list') : 'more',
    error: undefined,
  }),

  setError: (orderList, {message, code}) => ({
    ...orderList,
    error: !orderList.list.length ? {message, code} : undefined, loading: undefined,
  }),

  appendPage: (orderList, {page, users}) => {
    const orders = makeOrders(page, users)
    return {
      ...orderList,
      list: [...orderList.list, ...orders],
      offset: orderList.offset + orders.length,
      total: OrderPage.getTotal(page),
      loading: undefined,
    }
  },

  refresh: (orderList, {page, users}) => {
    const orders = makeOrders(page, users)
    return {...orderList, list: orders, offset: orders.length, total: OrderPage.getTotal(page), loading: undefined}
  },

  setOrderUpdating: (orderList, {id, updating}) => {
    if (!OrderList.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
    return {
      ...orderList,
      list: orderList.list.map((order) => order.id === id ? {...order, updating} : order),
    }
  },

  updateOrder: (orderList, {id, updates}) => {
    if (!OrderList.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
    if (OrderList.isOrderUpdating(orderList, id))
      throw new InputError(`Order "${id}" is being updated`, {code: 'order-is-updating'})
    if (!v.is(updatesSchema, updates)) throw new InputError('Order updates must be an object', {code: 'invalid-updates'})

    const fields = Object.keys(updates)
    const notUpdatableFields = fields.filter((name) => !updatableFields.includes(name))
    if (notUpdatableFields.length) throw new InputError(
      `Order list fields are not updatable: ${notUpdatableFields.join(', ')}`,
      {code: 'field-not-updatable'},
    )

    const invalidFields = fields.filter((name) => !OrderRecord.isValidField(name, updates[name]))
    if (invalidFields.length) throw new InputError(
      `Order list fields have invalid values: ${invalidFields.join(', ')}`,
      {code: 'invalid-field-value'},
    )

    const hasChanges = orderList.list.some((order) =>
      order.id === id && fields.some((name) => order[name] !== updates[name]))
    if (!hasChanges) return orderList

    return {
      ...orderList,
      list: orderList.list.map((order) => order.id === id ? {...order, ...updates} : order),
    }
  },

  removeOrder: (orderList, id) => {
    if (!OrderList.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
    return {
      ...orderList,
      list: orderList.list.filter((order) => order.id !== id),
      offset: orderList.offset - 1,
      total: orderList.total - 1,
    }
  },

  hasOrders: ({list: {length}}) => length > 0,

  hasOrder: ({list}, id) => list.some((order) => order.id === id),

  isOrderUpdating: ({list}, id) => list.find((order) => order.id === id)?.updating === true,

  getPage: ({offset, limit}) => Math.ceil(offset / limit),

  getTotalPages: ({total, limit}) => Math.ceil(total / limit),

  isLoading: ({loading}) => loading !== undefined,

  getLoading: ({loading}) => loading,

  hasMore: ({list, total}) => list.length < total,

  canLoadMore: (orderList) => OrderList.hasMore(orderList) && !OrderList.isLoading(orderList) && !orderList.error,
}

export const makeOrderNotInListError = (id) =>
  new InputError(`Order "${id}" is not in the list`, {code: 'order-not-in-list'})

const defaultLimit = 5

const makeOrders = (page, users) => {
  const userNames = new Map()
  for (const {id, name} of users)
    if (!userNames.has(id)) userNames.set(id, name)

  return OrderPage.getList(page).map((order) => makeOrder(order, userNames))
}

const makeOrder = ({id, createdDate, user, sum, paymentStatus, fulfillmentStatus}, userNames) => ({
  id, createdDate, sum, paymentStatus, fulfillmentStatus,
  userName: userNames.get(user),
  updating: false,
})

const pageSizeSchema = v.pipe(v.number(), v.integer(), v.minValue(1))

const updatesSchema = v.looseObject({})

// Their values follow the order record's rules
const updatableFields = ['paymentStatus', 'fulfillmentStatus']
