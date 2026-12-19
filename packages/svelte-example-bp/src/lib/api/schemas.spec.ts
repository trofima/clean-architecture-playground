import {describe, expect, it} from 'vitest'
import {makeOrderRecord, makeUser} from '../../mocks/data.ts'
import {ApiError} from './api-error.ts'
import {orderRecordSchema, parseOrderPage, parseRecord, parseUsers, userSchema, validateChanges} from './schemas.ts'

const parseOrder = (data: unknown) => parseRecord('order', orderRecordSchema, data)
const parseUser = (data: unknown) => parseRecord('user', userSchema, data)

const invalidRecord = (message: string) => expect.objectContaining({
  constructor: ApiError,
  message,
  code: 'invalid-record',
})

describe('order record', () => {
  it('is read as it comes, when valid', () => {
    const order = makeOrderRecord()
    expect(parseOrder(order)).toEqual(order)
  })

  it('keeps only its known fields', () => {
    expect(parseOrder({...makeOrderRecord(), extra: 'field'})).not.toHaveProperty('extra')
  })

  it('accepts timestamps with a time zone offset', () => {
    expect(() => parseOrder(makeOrderRecord({createdDate: '2023-11-12T10:12:00+02:00'}))).not.toThrow()
  })

  it.each([null, 'order', 5, []])('is not an object: %j', (data) => {
    expect(() => parseOrder(data)).toThrow(invalidRecord('Invalid order record: is not an object'))
  })

  it.each([
    ['id', 5],
    ['createdDate', '12 Nov 2023'],
    ['updatedDate', '2023-11-12'],
    ['user', undefined],
    ['sum', -1],
    ['sum', Infinity],
    ['sum', Number.NaN],
    ['sum', '120.50'],
    ['paymentStatus', 'refunded'],
    ['fulfillmentStatus', 'shipped'],
    ['shippingAddress', ''],
    ['shippingAddress', ' \t'],
  ])('has an invalid field: %s = %j', (field, value) => {
    expect(() => parseOrder({...makeOrderRecord(), [field]: value}))
      .toThrow(invalidRecord(`Invalid order record: has invalid fields: ${field}`))
  })

  it('names all its invalid fields, each once', () => {
    expect(() => parseOrder({...makeOrderRecord(), sum: 'many', user: 5, shippingAddress: undefined}))
      .toThrow(invalidRecord('Invalid order record: has invalid fields: user, sum, shippingAddress'))
  })
})

describe('user record', () => {
  it('is read as it comes, when valid', () => {
    expect(parseUser(makeUser())).toEqual(makeUser())
  })

  it('keeps only its known fields', () => {
    expect(parseUser({...makeUser(), password: 'secret'})).not.toHaveProperty('password')
  })

  it('is not an object', () => {
    expect(() => parseUser('user')).toThrow(invalidRecord('Invalid user record: is not an object'))
  })

  it.each([['id', 1], ['name', null], ['billingAddress', undefined]])('has an invalid field: %s = %j', (field, value) => {
    expect(() => parseUser({...makeUser(), [field]: value}))
      .toThrow(invalidRecord(`Invalid user record: has invalid fields: ${field}`))
  })
})

describe('user records', () => {
  it('are read as they come, when valid', () => {
    const users = [makeUser(), makeUser({id: '2'})]
    expect(parseUsers(users)).toEqual(users)
  })

  it('may be none', () => {
    expect(parseUsers([])).toEqual([])
  })

  it('are not a list', () => {
    expect(() => parseUsers({list: []})).toThrow(invalidRecord('Invalid user records: is not a list'))
  })

  it('have an invalid one', () => {
    expect(() => parseUsers([makeUser(), {id: '2'}]))
      .toThrow(invalidRecord('Invalid user record: has invalid fields: name, billingAddress'))
  })
})

describe('order page', () => {
  it('is read as it comes, when valid', () => {
    const page = {list: [makeOrderRecord()], total: 11}
    expect(parseOrderPage(page)).toEqual(page)
  })

  it('keeps only the known fields of the page and its orders', () => {
    const page = parseOrderPage({list: [{...makeOrderRecord(), extra: 1}], total: 1, offset: 0})
    expect(page).toEqual({list: [makeOrderRecord()], total: 1})
  })

  it('is not an object', () => {
    expect(() => parseOrderPage(undefined)).toThrow(invalidRecord('Invalid order page record: is not an object'))
  })

  it.each([
    ['list', {}],
    ['total', -1],
    ['total', 1.5],
    ['total', '10'],
  ])('has an invalid field: %s = %j', (field, value) => {
    expect(() => parseOrderPage({list: [], total: 0, [field]: value}))
      .toThrow(invalidRecord(`Invalid order page record: has invalid fields: ${field}`))
  })

  it('has a total less than its orders', () => {
    expect(() => parseOrderPage({list: [makeOrderRecord(), makeOrderRecord({id: '2'})], total: 1}))
      .toThrow(invalidRecord('Invalid order page record: total is less than list length'))
  })

  it('has an invalid order', () => {
    expect(() => parseOrderPage({list: [makeOrderRecord({sum: -5})], total: 1}))
      .toThrow(invalidRecord('Invalid order record: has invalid fields: sum'))
  })
})

describe('validateChanges', () => {
  const changes = {paymentStatus: 'paid', fulfillmentStatus: 'pending', shippingAddress: 'Kyiv'} as const

  it('finds no errors in valid changes', () => {
    expect(validateChanges(changes)).toEqual({})
  })

  it.each([
    ['paymentStatus', 'refunded', 'Payment status must be one of: paid, unpaid'],
    ['fulfillmentStatus', 'shipped', 'Fulfillment status must be one of: pending, fulfilled'],
    ['shippingAddress', '', 'Shipping address is required'],
    ['shippingAddress', '   ', 'Shipping address is required'],
  ])('tells how %s = %j breaks its rule', (field, value, error) => {
    expect(validateChanges({...changes, [field]: value})).toEqual({[field]: error})
  })

  it('tells the error of each invalid field', () => {
    expect(validateChanges({...changes, paymentStatus: 'refunded' as never, shippingAddress: ''})).toEqual({
      paymentStatus: 'Payment status must be one of: paid, unpaid',
      shippingAddress: 'Shipping address is required',
    })
  })
})
