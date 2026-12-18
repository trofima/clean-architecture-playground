import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {OrderPage} from './order-page.js'
import {OrderPageStub} from './test-fixtures.js'
import {assertInvalidRecord} from '../test-fixtures.js'
import {OrderStoreError} from './order-store.js'

suite('order page', () => {
  suite('make', () => {
    test('return valid page', () => {
      const page = OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 10})
      assert.deepEqual(OrderPage.make(page), page)
    })

    test('keep only known fields of page and its orders', () => {
      const order = OrderRecordStub.make()
      const page = OrderPageStub.makeCorrupted({list: [{...order, unknown: 'field'}]})
      assert.deepEqual(OrderPage.make({...page, unknown: 'field'}), OrderPageStub.make({list: [order]}))
    })

    test('reject not an object', () => {
      for (const value of [undefined, null, 'page', 1])
        assertInvalidRecord(OrderPage.make, value, {type: OrderStoreError, message: 'Invalid order page record: is not an object'})
    })

    test('reject invalid fields', () => {
      const invalidFields = {
        list: [undefined, {}, 'orders'],
        total: [undefined, '1', -1, 1.5, NaN],
      }

      for (const [field, values] of Object.entries(invalidFields))
        for (const value of values)
          assertInvalidRecord(
            OrderPage.make,
            OrderPageStub.makeCorrupted({[field]: value}),
            {type: OrderStoreError, message: `Invalid order page record: has invalid fields: ${field}`},
          )
    })

    test('reject total less than list length', () => {
      assertInvalidRecord(
        OrderPage.make,
        OrderPageStub.makeCorrupted({list: OrderRecordStub.makeMany(2), total: 1}),
        {type: OrderStoreError, message: 'Invalid order page record: total is less than list length'},
      )
    })

    test('reject invalid order in list', () => {
      assertInvalidRecord(
        OrderPage.make,
        OrderPageStub.makeCorrupted({list: [OrderRecordStub.make(), OrderRecordStub.makeCorrupted({sum: -1})]}),
        {type: OrderStoreError, message: 'Invalid order record: has invalid fields: sum'},
      )
    })
  })

  suite('get list', () => {
    test('return page orders', () => {
      const list = OrderRecordStub.makeMany(2)
      assert.deepEqual(OrderPage.getList(OrderPageStub.make({list})), list)
    })
  })

  suite('get total', () => {
    test('return total number of orders', () => {
      assert.equal(OrderPage.getTotal(OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 10})), 10)
    })
  })

  suite('get unique user ids', () => {
    test('return ids in order of first appearance', () => {
      const page = OrderPageStub.make({list: [
        OrderRecordStub.make({id: '1', user: 'secondUserId'}),
        OrderRecordStub.make({id: '2', user: 'firstUserId'}),
        OrderRecordStub.make({id: '3', user: 'secondUserId'}),
      ]})
      assert.deepEqual(OrderPage.getUniqueUserIds(page), ['secondUserId', 'firstUserId'])
    })

    test('return no ids for empty page', () => {
      assert.deepEqual(OrderPage.getUniqueUserIds(OrderPageStub.make()), [])
    })
  })

  suite('is empty', () => {
    test('true when page has no orders', () => {
      assert.isTrue(OrderPage.isEmpty(OrderPageStub.make()))
      assert.isTrue(OrderPage.isEmpty(OrderPageStub.make({total: 10})))
    })

    test('false when page has orders', () => {
      assert.isFalse(OrderPage.isEmpty(OrderPageStub.make({list: OrderRecordStub.makeMany(1)})))
    })
  })
})
