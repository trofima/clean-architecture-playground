import {assert} from 'chai'
import {setupOrder} from '../test-fixtures.js'
import {DataStoreError} from '../../dependencies/data-store/data-store.js'
import {UserRecord} from '../../dependencies/data-store/user-record.js'
import {OrderRecordStub} from '../../dependencies/data-store/test-fixtures.js'

suite('Render order', () => {
  test('initialize order presentation', async () => {
    const {order, presentation} = setupOrder()

    const rendering = order.render('id')

    assert.deepEqual(presentation.get(), {
      loading: true,
      data: {},
      originalData: {},
      error: undefined,
      hasChanges: false,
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
      createdDate: '2024-07-10T11:85:20.390Z',
      updatedDate: '2024-10-30T24:48:15.555Z',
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
      dataStore.get.for('user', userData.id).returns(UserRecord.make(userData))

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
})
