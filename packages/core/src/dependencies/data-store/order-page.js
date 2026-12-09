import {isNonNegativeInteger} from '../../validation/validation.js'
import {validateRecord} from './data-store.js'
import {OrderRecord} from './order-record.js'

export const OrderPage = {
  validate: (page) => {
    const {list, total} = validateRecord('order page', page, {
      list: Array.isArray,
      total: isNonNegativeInteger,
    }, {
      'total is less than list length': ({list, total}) => total >= list.length,
    })
    return {list: list.map(OrderRecord.validate), total}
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
