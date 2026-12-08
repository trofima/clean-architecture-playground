import {assert} from 'chai'
import {OrderListPresentation} from '../entities/order-list-presentation.js'
import {setupOrderList} from '../../dependencies/test-utilities.js'

suite('update order in list', () => {
  test('update order data', async () => {
    const {orderList, presentation} = setupOrderList({
      presentation: OrderListPresentation.make({list: [
        OrderListPresentation.makeOrder({id: 'id', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
      ]}),
    })

    await orderList.updateOrder('id', {paymentStatus: 'paid'})
    assert.equal(presentation.get().list.at(0).paymentStatus, 'paid')

    await orderList.updateOrder('id', {paymentStatus: 'unpaid'})
    assert.equal(presentation.get().list.at(0).paymentStatus, 'unpaid')

    await orderList.updateOrder('id', {fulfillmentStatus: 'fulfilled'})
    assert.equal(presentation.get().list.at(0).fulfillmentStatus, 'fulfilled')

    await orderList.updateOrder('id', {fulfillmentStatus: 'pending'})
    assert.equal(presentation.get().list.at(0).fulfillmentStatus, 'pending')

    await orderList.updateOrder('id', {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
    assert.deepInclude(presentation.get().list.at(0), {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
  })

  test('update order by id', async () => {
    const {orderList, presentation} = setupOrderList({
      presentation: OrderListPresentation.make({list: [
        OrderListPresentation.makeOrder({id: 'notUpdatingId', paymentStatus: 'unpaid'}),
        OrderListPresentation.makeOrder({id: 'id', paymentStatus: 'unpaid'}),
        OrderListPresentation.makeOrder({id: 'anotherId', paymentStatus: 'unpaid'}),
      ]}),
    })

    await orderList.updateOrder('id', {paymentStatus: 'paid'})
    assert.equal(presentation.get().list.at(1).paymentStatus, 'paid')

    await orderList.updateOrder('anotherId', {paymentStatus: 'paid'})
    assert.equal(presentation.get().list.at(2).paymentStatus, 'paid')

    assert.equal(presentation.get().list.at(0).paymentStatus, 'unpaid')
  })
})
