import {assert} from 'chai'
import {setupOrder} from '../test-fixtures.js'
import {DataStoreError} from '../../dependencies/data-store/data-store.js'
import {UserRecordStub, OrderRecordStub} from '../../dependencies/data-store/test-fixtures.js'

suite('Render order', () => {
  test('initialize order presentation', async () => {
    const {order, presentation} = setupOrder()

    const rendering = order.render('id')

    assert.deepEqual(presentation.get(), {
      loading: true,
      data: undefined,
      originalData: undefined,
      error: undefined,
      hasChanges: false,
      fieldErrors: {},
    })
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
      const {order, presentation, dataStore} = setupOrder()
      dataStore.get.for('order', {id: orderData.id}).returns(OrderRecordStub.make(orderData))
      dataStore.get.for('user', userData.id).returns(UserRecordStub.make(userData))

      await order.render(orderData.id)

      const expectedData = {...orderData, user: userData}
      assert.deepEqual(presentation.get().data, expectedData)
      assert.deepEqual(presentation.get().originalData, expectedData)
    })
  })

  test('hide loader when order loaded', async () => {
    const {order, presentation} = setupOrder()

    await order.render('id')

    assert.equal(presentation.get().loading, false)
  })

  ;[
    {message: 'Oj vej', code: '001'},
    {message: 'Oj vavoj', code: '100'},
  ].forEach(({message, code}) => {
    test('present error, when data getting failed', async () => {
      const {order, presentation, dataStore} = setupOrder()
      dataStore.get.fails(new DataStoreError(message, {code}))

      await order.render('id')

      assert.deepInclude(presentation.get(), {
        loading: false,
        error: {message, code},
      })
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
      const {order, presentation, dataStore} = setupOrder()
      dataStore.get.for('order', {id: orderRecord.id}).returns(orderRecord)
      dataStore.get.for('user', user.id).returns(user)

      await order.render(orderRecord.id)

      assert.deepInclude(presentation.get(), {
        loading: false,
        error: {message, code: 'invalid-record'},
      })
    })
  })
})
