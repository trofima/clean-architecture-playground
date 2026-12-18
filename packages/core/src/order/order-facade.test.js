import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../errors/input-error.js'
import {assertCoreError, assertCoreErrorAsync} from '../errors/test-fixtures.js'
import {setupOrder} from './test-fixtures.js'

suite('order facade', () => {
  test('notify presentation subscribers about order changes', async () => {
    const {order, presentation} = setupOrder()
    const statuses = []
    presentation.subscribe(({status}) => statuses.push(status))

    await order.render('id')

    assert.deepEqual(statuses, ['loading', 'editing'])
  })

  test('stop notifying unsubscribed presentation subscriber', async () => {
    const {order, presentation} = setupOrder()
    const statuses = []
    const subscriber = ({status}) => statuses.push(status)
    presentation.subscribe(subscriber)

    presentation.unsubscribe(subscriber)
    await order.render('id')

    assert.deepEqual(statuses, [])
  })

  suite('dispose', () => {
    const disposedError = {type: InputError, message: 'Facade is disposed', code: 'facade-disposed'}

    test('reject use cases after disposal', async () => {
      const {order} = setupOrder()

      order.dispose()

      await assertCoreErrorAsync(() => order.render('id'), disposedError)
      await assertCoreErrorAsync(() => order.close(), disposedError)
      await assertCoreErrorAsync(() => order.confirmClose(), disposedError)
      assertCoreError(() => order.changeField('paymentStatus', 'paid'), disposedError)
      await assertCoreErrorAsync(() => order.save(), disposedError)
      assertCoreError(() => order.presentation.get(), disposedError)
      assertCoreError(() => order.presentation.subscribe(() => {}), disposedError)
      assertCoreError(() => order.dispose(), disposedError)
    })

    test('allow unsubscribing presentation subscriber after disposal', async () => {
      const {order, orderStore} = setupOrder()
      const statuses = []
      const subscriber = ({status}) => statuses.push(status)
      order.presentation.subscribe(subscriber)
      orderStore.getOrder.defer()
      const rendering = order.render('id')
      order.dispose()

      order.presentation.unsubscribe(subscriber)
      await orderStore.getOrder.resolve(0, OrderRecordStub.make({id: 'id'}))
      await rendering

      assert.deepEqual(statuses, ['loading'])
    })

    test('ignore order, which is loaded after disposal', async () => {
      const {order, presentation, orderStore} = setupOrder()
      const statuses = []
      presentation.subscribe(({status}) => statuses.push(status))
      orderStore.getOrder.defer()
      const rendering = order.render('id')

      order.dispose()
      await orderStore.getOrder.resolve(0, OrderRecordStub.make({id: 'id'}))
      await rendering

      assert.deepEqual(statuses, ['loading'])
    })
  })
})
