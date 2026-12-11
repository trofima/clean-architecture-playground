import {isNonNegativeInteger} from '../../validation/validation.js'
import {makeRecord} from './data-store.js'
import {OrderRecord} from './order-record.js'

export const OrderPage = {
  make: (page) => {
    const {list, total} = makeRecord('order page', page, {
      list: Array.isArray,
      total: isNonNegativeInteger,
    }, {
      'total is less than list length': ({list, total}) => total >= list.length,
    })
    return {list: list.map(OrderRecord.make), total}
  },

  getList: ({list}) => list,

  getTotal: ({total}) => total,

  getUniqueUserIds: ({list}) => {
    const userIds = list.map(({user}) => user)
    const uniqueUserIds = new Set(userIds)
    return Array.from(uniqueUserIds)
  },

  isEmpty: ({list}) => list.length === 0,
}
