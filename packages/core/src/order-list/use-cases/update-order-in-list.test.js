import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {setupRenderedOrderList} from '../test-fixtures.js'

suite('update order in list', () => {
  const saveOrder = async ({orderManagement, orderStore}, orderRecord, changes) => {
    orderStore.getOrder.for(orderRecord.id).returns(orderRecord)
    const order = orderManagement.makeOrder()
    await order.render(orderRecord.id)
    Object.entries(changes).forEach(([name, value]) => order.changeField(name, value))
    await order.save()
  }

  test('show saved values of listed order', async () => {
    const listed = OrderRecordStub.make({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})
    const setup = await setupRenderedOrderList({orders: [listed, OrderRecordStub.make({id: '2', paymentStatus: 'unpaid'})]})

    await saveOrder(setup, listed, {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

    const [saved, other] = setup.presentation.get().orders
    assert.deepInclude(saved, {id: '1', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
    assert.deepInclude(other, {id: '2', paymentStatus: 'unpaid'})
  })

  test('show values of listed order as data store saved them', async () => {
    const listed = OrderRecordStub.make({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})
    const setup = await setupRenderedOrderList({orders: [listed]})
    setup.orderStore.saveOrder.returns({...listed, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

    await saveOrder(setup, listed, {paymentStatus: 'paid'})

    const [saved] = setup.presentation.get().orders
    assert.deepInclude(saved, {id: '1', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
  })

  test('keep listed order, when saving failed', async () => {
    const listed = OrderRecordStub.make({id: '1', paymentStatus: 'unpaid'})
    const setup = await setupRenderedOrderList({orders: [listed]})
    const renderedPresentation = setup.presentation.get()
    setup.orderStore.saveOrder.fails(new Error('Oj vej'))

    await saveOrder(setup, listed, {paymentStatus: 'paid'})

    assert.deepEqual(setup.presentation.get(), renderedPresentation)
  })

  test('ignore order, which is not listed', async () => {
    const setup = await setupRenderedOrderList({orders: OrderRecordStub.makeWithIds('1')})
    const renderedPresentation = setup.presentation.get()

    await saveOrder(setup, OrderRecordStub.make({id: 'notListed', paymentStatus: 'unpaid'}), {paymentStatus: 'paid'})

    assert.deepEqual(setup.presentation.get(), renderedPresentation)
    assert.isFalse(setup.notifier.notify.called)
  })

  test('ignore order, which is being removed', async () => {
    const listed = OrderRecordStub.make({id: '1', paymentStatus: 'unpaid'})
    const setup = await setupRenderedOrderList({orders: [listed]})
    const {orderList, presentation, notifier, prompter, orderStore} = setup
    prompter.confirm.defer()
    orderStore.removeOrder.defer()
    const removing = orderList.removeOrder('1')
    await prompter.confirm.resolve(0, true)
    const removingPresentation = presentation.get()

    await saveOrder(setup, listed, {paymentStatus: 'paid'})

    assert.deepEqual(presentation.get(), removingPresentation)
    assert.isFalse(notifier.notify.called)
    await orderStore.removeOrder.resolve(0)
    await removing
  })
})
