import {assert} from 'chai'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../../errors/input-error.js'
import {assertCoreErrorAsync} from '../../errors/test-fixtures.js'
import {setupLoadedOrder, setupOrder} from '../test-fixtures.js'
import {OrderStoreError} from '../../dependencies/order-store/order-store.js'

suite('Render order', () => {
  test('present no status before rendering', () => {
    const {presentation} = setupOrder()

    assert.deepEqual(presentation.get(), {status: undefined})
  })

  test('present loading order', async () => {
    const {order, presentation} = setupOrder()

    const rendering = order.render('id')

    assert.deepEqual(presentation.get(), {status: 'loading'})
    await rendering
  })

  ;[{
    orderData: {
      id: 'id',
      createdDate: '2023-11-12T08:12:01.010Z',
      updatedDate: '2024-12-24T17:57:03.444Z',
      user: 'userId',
      sum: 0.5,
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: 'address',
    },
    userData: {id: 'userId', name: 'name', billingAddress: 'billing address'},
  }, {
    orderData: {
      id: 'anotherId',
      createdDate: '2024-07-10T11:55:20.390Z',
      updatedDate: '2024-10-30T23:48:15.555Z',
      user: 'anotherUserId',
      sum: 5.6,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      shippingAddress: 'another shipping address',
    },
    userData: {id: 'anotherUserId', name: 'another name', billingAddress: 'another billing address'},
  }].forEach(({orderData, userData}) => {
    test('present order data', async () => {
      const {order, presentation, orderStore, userStore} = setupOrder()
      orderStore.getOrder.for(orderData.id).returns(OrderRecordStub.make(orderData))
      userStore.getUser.for(userData.id).returns(UserRecordStub.make(userData))

      await order.render(orderData.id)

      assert.deepEqual(presentation.get(), {
        status: 'editing',
        order: {...orderData, user: userData},
        canSave: false,
        closeNeedsConfirmation: false,
        fieldErrors: {},
      })
    })
  })

  ;[
    {message: 'Oj vej', code: '001'},
    {message: 'Oj vavoj', code: '100'},
  ].forEach(({message, code}) => {
    test('present error, when data getting failed', async () => {
      const {order, presentation, orderStore} = setupOrder()
      orderStore.getOrder.fails(new OrderStoreError(message, {code}))

      await order.render('id')

      assert.deepEqual(presentation.get(), {status: 'failed', error: {message, code}})
    })
  })

  ;[{
    order: OrderRecordStub.makeCorrupted({sum: -1}),
    user: UserRecordStub.make(),
    message: 'Invalid order record: has invalid fields: sum',
  }, {
    order: OrderRecordStub.make(),
    user: UserRecordStub.makeCorrupted({name: null}),
    message: 'Invalid user record: has invalid fields: name',
  }].forEach(({order: orderRecord, user, message}) => {
    test('present error, when data store returns invalid data', async () => {
      const {order, presentation, orderStore, userStore} = setupOrder()
      orderStore.getOrder.for(orderRecord.id).returns(orderRecord)
      userStore.getUser.for(user.id).returns(user)

      await order.render(orderRecord.id)

      assert.deepEqual(presentation.get(), {status: 'failed', error: {message, code: 'invalid-record'}})
    })
  })

  test('reject rendering, while order is being saved', async () => {
    const {order, presentation, orderStore} = await setupLoadedOrder()
    order.changeField('paymentStatus', 'paid')
    orderStore.saveOrder.defer()

    const saving = order.save()

    const savingPresentation = presentation.get()
    await assertCoreErrorAsync(() => order.render('anotherId'), {
      type: InputError,
      message: 'Order is being saved',
      code: 'order-is-saving',
    })
    assert.deepEqual(presentation.get(), savingPresentation)

    const savingCompletion = orderStore.saveOrder.resolve(0)
    await savingCompletion
    await saving
  })

  suite('when rendered again during rendering', () => {
    test('present only latest order, when previous order arrives later', async () => {
      const {order, presentation, orderStore, userStore} = setupOrder()
      orderStore.getOrder.defer()
      userStore.getUser.defer()

      const renderingPrevious = order.render('previous')
      const renderingLatest = order.render('latest')
      const latestOrder = orderStore.getOrder.resolve(1, OrderRecordStub.make({id: 'latest', user: 'latestUser'}))
      await latestOrder
      const latestUser = userStore.getUser.resolve(0, UserRecordStub.make({id: 'latestUser'}))
      await latestUser
      await renderingLatest
      const previousOrder = orderStore.getOrder.resolve(0, OrderRecordStub.make({id: 'previous'}))
      await previousOrder
      await renderingPrevious

      assert.equal(presentation.get().order.id, 'latest')
    })

    test('present only latest order, when previous user arrives later', async () => {
      const {order, presentation, orderStore, userStore} = setupOrder()
      orderStore.getOrder.defer()
      userStore.getUser.defer()

      const renderingPrevious = order.render('previous')
      const previousOrder = orderStore.getOrder.resolve(0, OrderRecordStub.make({id: 'previous', user: 'previousUser'}))
      await previousOrder
      const renderingLatest = order.render('latest')
      const previousUserArrival = userStore.getUser.resolve(0, UserRecordStub.make({id: 'previousUser'}))
      await previousUserArrival
      await renderingPrevious

      assert.deepEqual(presentation.get(), {status: 'loading'})

      const latestOrder = orderStore.getOrder.resolve(1, OrderRecordStub.make({id: 'latest', user: 'latestUser'}))
      await latestOrder
      const latestUser = userStore.getUser.resolve(1, UserRecordStub.make({id: 'latestUser'}))
      await latestUser
      await renderingLatest

      assert.equal(presentation.get().order.id, 'latest')
    })

    test('ignore failure of previous rendering', async () => {
      const {order, presentation, orderStore, userStore} = setupOrder()
      orderStore.getOrder.defer()
      userStore.getUser.defer()

      const renderingPrevious = order.render('previous')
      const renderingLatest = order.render('latest')
      const previousOrderFailure = orderStore.getOrder.reject(0, new OrderStoreError('Oj vej', {code: '001'}))
      await previousOrderFailure
      await renderingPrevious

      assert.deepEqual(presentation.get(), {status: 'loading'})

      const latestOrder = orderStore.getOrder.resolve(1, OrderRecordStub.make({id: 'latest', user: 'latestUser'}))
      await latestOrder
      const latestUser = userStore.getUser.resolve(0, UserRecordStub.make({id: 'latestUser'}))
      await latestUser
      await renderingLatest

      assert.equal(presentation.get().status, 'editing')
    })
  })
})
