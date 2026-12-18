import {describe, expect, it} from 'vitest'
import {makeOrderRecord, makeUser} from '../../test/fixtures.js'
import {ApiError} from './api-error.js'
import {parseOrderPage, parseOrderRecord, parseUser, parseUsers} from './schemas.js'

const invalidRecord = (message: string) => expect.objectContaining({name: 'ApiError', message, code: 'invalid-record'})

describe('server answers', () => {
  describe('order record', () => {
    it('is kept, when valid', () => {
      const record = makeOrderRecord()
      expect(parseOrderRecord(record)).toEqual(record)
    })

    it('keeps only known fields', () => {
      expect(parseOrderRecord({...makeOrderRecord(), extra: 'field'})).toEqual(makeOrderRecord())
    })

    it.each([null, 'order', 1, []])('is rejected, when not an object: %j', (value) => {
      expect(() => parseOrderRecord(value)).toThrow(invalidRecord('Invalid order record: is not an object'))
    })

    it.each([
      ['id', 1],
      ['createdDate', '2024-01-01'],
      ['createdDate', 'not a date'],
      ['updatedDate', '2024-01-01T00:00:00Z'],
      ['user', undefined],
      ['sum', -1],
      ['sum', Infinity],
      ['sum', '1'],
      ['paymentStatus', 'refunded'],
      ['fulfillmentStatus', 'shipped'],
      ['shippingAddress', null],
    ])('is rejected, when %s is %j', (field, value) => {
      expect(() => parseOrderRecord({...makeOrderRecord(), [field]: value}))
        .toThrow(invalidRecord(`Invalid order record: has invalid fields: ${field}`))
    })

    it('lists all invalid fields', () => {
      expect(() => parseOrderRecord({...makeOrderRecord(), id: 1, sum: -1, shippingAddress: null}))
        .toThrow(invalidRecord('Invalid order record: has invalid fields: id, sum, shippingAddress'))
    })

    it('accepts a zero sum and an empty shipping address', () => {
      expect(parseOrderRecord(makeOrderRecord({sum: 0, shippingAddress: ''}))).toMatchObject({sum: 0, shippingAddress: ''})
    })
  })

  describe('user', () => {
    it('is kept without unknown fields, when valid', () => {
      expect(parseUser({...makeUser(), extra: 1})).toEqual(makeUser())
    })

    it('is rejected, when not an object', () => {
      expect(() => parseUser(null)).toThrow(invalidRecord('Invalid user record: is not an object'))
    })

    it.each(['id', 'name', 'billingAddress'])('is rejected, when %s is invalid', (field) => {
      expect(() => parseUser({...makeUser(), [field]: null})).toThrow(invalidRecord(`Invalid user record: has invalid fields: ${field}`))
    })

    it('list is kept, when valid', () => {
      expect(parseUsers([makeUser({id: '1'}), makeUser({id: '2'})])).toEqual([makeUser({id: '1'}), makeUser({id: '2'})])
      expect(parseUsers([])).toEqual([])
    })

    it('list is rejected, when not a list', () => {
      expect(() => parseUsers({})).toThrow(invalidRecord('Invalid user records: is not a list'))
    })

    it('list is rejected with its invalid user', () => {
      expect(() => parseUsers([makeUser(), {...makeUser(), name: 1}])).toThrow(invalidRecord('Invalid user record: has invalid fields: name'))
    })
  })

  describe('order page', () => {
    it('is kept, when valid', () => {
      const page = {list: [makeOrderRecord({id: '1'}), makeOrderRecord({id: '2'})], total: 5}
      expect(parseOrderPage(page)).toEqual(page)
    })

    it('keeps only known fields of the page and its orders', () => {
      expect(parseOrderPage({list: [{...makeOrderRecord(), extra: 1}], total: 1, extra: 2}))
        .toEqual({list: [makeOrderRecord()], total: 1})
    })

    it('is rejected, when not an object', () => {
      expect(() => parseOrderPage([])).toThrow(invalidRecord('Invalid order page record: is not an object'))
    })

    it.each([
      [{list: {}, total: 0}, 'list'],
      [{total: 0}, 'list'],
      [{list: [], total: -1}, 'total'],
      [{list: [], total: 1.5}, 'total'],
      [{list: []}, 'total'],
      [{list: null, total: null}, 'list, total'],
    ])('is rejected with invalid fields: %j', (page, fields) => {
      expect(() => parseOrderPage(page)).toThrow(invalidRecord(`Invalid order page record: has invalid fields: ${fields}`))
    })

    it('is rejected, when its total is less than its orders', () => {
      expect(() => parseOrderPage({list: [makeOrderRecord(), makeOrderRecord()], total: 1}))
        .toThrow(invalidRecord('Invalid order page record: total is less than list length'))
    })

    it('is rejected with its invalid order', () => {
      expect(() => parseOrderPage({list: [{...makeOrderRecord(), sum: -1}], total: 1}))
        .toThrow(invalidRecord('Invalid order record: has invalid fields: sum'))
    })
  })

  it('failures are api errors', () => {
    expect(() => parseUser(null)).toThrow(ApiError)
  })
})
