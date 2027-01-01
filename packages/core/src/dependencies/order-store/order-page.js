import * as v from 'valibot'
import {OrderRecord} from '@clean-architecture-playground/domain'
import {OrderStoreError} from './order-store.js'
import {readRecord} from '../read-record.js'

export const OrderPage = {
  make: (page) => {
    const result = v.safeParse(schema, page)
    if (!result.success) throw OrderStoreError.invalidRecord('order page', describeIssues(result.issues))
    const {list, total} = result.output
    if (total < list.length) throw OrderStoreError.invalidRecord('order page', 'total is less than list length')
    return {list: list.map((order) => readRecord(OrderRecord.make, order, OrderStoreError)), total}
  },

  getList: ({list}) => list,

  getTotal: ({total}) => total,

  getUniqueUserIds: ({list}) => {
    const uniqueUserIds = new Set()
    for (const {user} of list) uniqueUserIds.add(user)
    return Array.from(uniqueUserIds)
  },

  isEmpty: ({list}) => list.length === 0,
}

const schema = v.object({
  list: v.array(v.unknown()),
  total: v.pipe(v.number(), v.integer(), v.minValue(0)),
})

const describeIssues = (issues) => {
  const invalidFields = [...new Set(issues.flatMap(({path}) => path?.[0]?.key ?? []))]
  return invalidFields.length ? `has invalid fields: ${invalidFields.join(', ')}` : 'is not an object'
}
