import {describe, expect, it} from 'vitest'
import * as z from 'zod/mini'
import {makeOrderDto, makeUser} from '@/testing/fixtures'
import {orderChangesSchema, orderDtoSchema, orderPageSchema, userSchema, usersSchema} from './order-schemas'

describe('order-schemas', () => {
  describe('orderDtoSchema', () => {
    it.each(['2024-01-01T04:05:06+02:00', '2024-01-01 04:05:06.123456789-0500'])(
      'accepts timestamp %s', createdDate => {
        expect(z.safeParse(orderDtoSchema, makeOrderDto({createdDate})).success).toBe(true)
      },
    )

    it('accepts a valid order and strips unknown fields', () => {
      const dto = makeOrderDto({sum: 0, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
      const result = z.safeParse(orderDtoSchema, {...dto, extraSecret: 'hidden'})

      expect(result.success).toBe(true)
      if (result.success) expect(result.data).toEqual(dto)
    })

    it.each([null, undefined, 'order', 42, []])('rejects non-object value: %o', (value) => {
      expect(z.safeParse(orderDtoSchema, value).success).toBe(false)
    })

    it.each([
      {field: 'id', value: 123},
      {field: 'createdDate', value: 'not-a-date'},
      {field: 'updatedDate', value: '2024-01-01'},
      {field: 'user', value: null},
      {field: 'sum', value: -0.01},
      {field: 'sum', value: Infinity},
      {field: 'sum', value: NaN},
      {field: 'createdDate', value: '2024-01-01T12:34Z'},
      {field: 'shippingAddress', value: '   '},
      {field: 'shippingAddress', value: ''},
      {field: 'sum', value: '10'},
      {field: 'paymentStatus', value: 'refunded'},
      {field: 'fulfillmentStatus', value: 'cancelled'},
      {field: 'shippingAddress', value: 99},
    ])('rejects invalid $field: $value', ({field, value}) => {
      const result = z.safeParse(orderDtoSchema, {...makeOrderDto(), [field]: value})

      expect(result.success).toBe(false)
      if (!result.success) expect(result.error.issues[0]?.path).toEqual([field])
    })
  })

  describe('orderPageSchema', () => {
    it('accepts a valid page and an empty page', () => {
      const nonEmpty = z.safeParse(orderPageSchema, {total: 2, list: [makeOrderDto({id: '1'})]})
      const empty = z.safeParse(orderPageSchema, {total: 0, list: []})

      expect(nonEmpty.success).toBe(true)
      expect(empty.success).toBe(true)
    })

    it.each([-1, 1.5, '1', null])('rejects invalid total: %o', (total) => {
      expect(z.safeParse(orderPageSchema, {total, list: []}).success).toBe(false)
    })

    it('rejects total smaller than list length and points to total', () => {
      const result = z.safeParse(orderPageSchema, {
        total: 1,
        list: [makeOrderDto({id: '1'}), makeOrderDto({id: '2'})],
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(['total'])
        expect(result.error.issues[0]?.message).toBe('is less than the list length')
      }
    })

    it('rejects invalid order items inside list', () => {
      const result = z.safeParse(orderPageSchema, {
        total: 1,
        list: [{...makeOrderDto(), sum: -5}],
      })

      expect(result.success).toBe(false)
      if (!result.success) expect(result.error.issues[0]?.path).toEqual(['list', 0, 'sum'])
    })
  })

  describe('userSchema & usersSchema', () => {
    it('accepts a valid user and strips unknown fields', () => {
      const user = makeUser()
      const result = z.safeParse(userSchema, {...user, password: 'secret'})

      expect(result.success).toBe(true)
      if (result.success) expect(result.data).toEqual(user)
    })

    it.each([
      {field: 'id', value: 1},
      {field: 'name', value: null},
      {field: 'billingAddress', value: undefined},
    ])('rejects invalid user $field', ({field, value}) => {
      expect(z.safeParse(userSchema, {...makeUser(), [field]: value}).success).toBe(false)
    })

    it('accepts empty and populated user arrays and rejects non-arrays', () => {
      expect(z.safeParse(usersSchema, []).success).toBe(true)
      expect(z.safeParse(usersSchema, [makeUser()]).success).toBe(true)
      expect(z.safeParse(usersSchema, {list: []}).success).toBe(false)
      expect(z.safeParse(usersSchema, [{...makeUser(), name: 7}]).success).toBe(false)
    })
  })

  describe('orderChangesSchema', () => {
    it.each([
      {paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: 'Main St 1'},
      {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', shippingAddress: '  Main St 2  '},
    ])('accepts valid changes: %o', (changes) => {
      expect(z.safeParse(orderChangesSchema, changes).success).toBe(true)
    })

    it.each(['', '   ', '\t\n'])('rejects blank shipping address: %j', (shippingAddress) => {
      const result = z.safeParse(orderChangesSchema, {
        paymentStatus: 'paid',
        fulfillmentStatus: 'pending',
        shippingAddress,
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(['shippingAddress'])
        expect(result.error.issues[0]?.message).toBe('Shipping address is required')
      }
    })

    it('rejects unknown payment or fulfillment statuses', () => {
      expect(z.safeParse(orderChangesSchema, {
        paymentStatus: 'refunded',
        fulfillmentStatus: 'pending',
        shippingAddress: 'Main St',
      }).success).toBe(false)

      expect(z.safeParse(orderChangesSchema, {
        paymentStatus: 'paid',
        fulfillmentStatus: 'shipped',
        shippingAddress: 'Main St',
      }).success).toBe(false)
    })
  })
})
