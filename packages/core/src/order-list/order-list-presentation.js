import {InputError} from '../errors/input-error.js'
import {OrderRecord} from '../dependencies/data-store/order-record.js'
import {OrderPage} from '../dependencies/data-store/order-page.js'
import {findInvalidFields, isObject, isPositiveInteger, oneOf, pickFields} from '../validation/validation.js'

export const OrderListPresentation = {
  make: ({limit = defaultLimit} = {}) => {
    if (!isPositiveInteger(limit)) throw new InputError('Limit must be a positive integer', {code: 'invalid-limit'})
    return {loading: false, error: undefined, list: [], offset: 0, limit, total: 0}
  },

  getNextPageQuery: ({offset, limit}) => ({offset, limit}),

  getRefreshQuery: ({offset, limit}) => ({offset: 0, limit: Math.max(offset, limit)}),

  setLoading: (orderList, loading) => ({...orderList, loading, error: undefined}),

  setError: (orderList, {message, code}) => ({
    ...orderList,
    error: !orderList.list.length ? {message, code} : undefined, loading: false,
  }),

  appendPage: (orderList, {page, users}) => {
    const orders = makeOrders(page, users)
    return {
      ...orderList,
      list: [...orderList.list, ...orders],
      offset: orderList.offset + orders.length,
      total: OrderPage.getTotal(page),
      loading: false,
    }
  },

  refresh: (orderList, {page, users}) => {
    const orders = makeOrders(page, users)
    return {...orderList, list: orders, offset: orders.length, total: OrderPage.getTotal(page), loading: false}
  },

  setOrderUpdating: (orderList, {id, updating}) => {
    if (!OrderListPresentation.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
    return {
      ...orderList,
      list: orderList.list.map((order) => order.id === id ? {...order, updating} : order),
    }
  },

  updateOrder: (orderList, {id, updates}) => {
    if (!OrderListPresentation.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
    if (!isObject(updates)) throw new InputError('Order updates must be an object', {code: 'invalid-updates'})

    const notUpdatableFields = Object.keys(updates).filter((name) => !updatableFields[name])
    if (notUpdatableFields.length) throw new InputError(
      `Order list fields are not updatable: ${notUpdatableFields.join(', ')}`,
      {code: 'field-not-updatable'},
    )

    const invalidFields = findInvalidFields(updates, pickFields(updatableFields, updates))
    if (invalidFields.length) throw new InputError(
      `Order list fields have invalid values: ${invalidFields.join(', ')}`,
      {code: 'invalid-field-value'},
    )

    return {
      ...orderList,
      list: orderList.list.map((order) => order.id === id ? {...order, ...updates} : order),
    }
  },

  removeOrder: (orderList, id) => {
    if (!OrderListPresentation.hasOrder(orderList, id)) throw makeOrderNotInListError(id)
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

  isLoading: ({loading}) => loading,
}

export const makeOrderNotInListError = (id) =>
  new InputError(`Order "${id}" is not in the list`, {code: 'order-not-in-list'})

const defaultLimit = 5

const makeOrders = (page, users) => OrderPage.getList(page).map((order) => makeOrder(order, users))

const makeOrder = ({id, createdDate, user, sum, paymentStatus, fulfillmentStatus}, users) => ({
  id, createdDate, sum, paymentStatus, fulfillmentStatus,
  user: users.find(({id: userId}) => userId === user)?.name,
  updating: false,
})

const updatableFields = {
  paymentStatus: oneOf(...OrderRecord.paymentStatuses),
  fulfillmentStatus: oneOf(...OrderRecord.fulfillmentStatuses),
}
