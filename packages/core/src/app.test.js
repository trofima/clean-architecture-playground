import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {setupOrderManagement} from './test-fixtures.js'

suite('order management', () => {
  test('make orders with separate state', async () => {
    const {orderManagement, orderStore} = setupOrderManagement()
    orderStore.getOrder.for('1').returns(OrderRecordStub.make({id: '1'}))
    orderStore.getOrder.for('2').returns(OrderRecordStub.make({id: '2'}))
    const first = orderManagement.makeOrder()
    const second = orderManagement.makeOrder()

    await first.render('1')
    await second.render('2')

    assert.equal(first.presentation.get().order.id, '1')
    assert.equal(second.presentation.get().order.id, '2')
  })

  test('make order lists with separate state', async () => {
    const {orderManagement} = setupOrderManagement()
    const first = orderManagement.makeOrderList()
    const second = orderManagement.makeOrderList()

    await first.render({pageSize: 2})
    await second.render({pageSize: 3})

    assert.equal(first.presentation.get().pageSize, 2)
    assert.equal(second.presentation.get().pageSize, 3)
  })
})
