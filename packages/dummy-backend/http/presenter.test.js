import {assert} from 'chai'
import {makeHttpPresenter} from './presenter.js'

suite('http presenter', () => {
  const present = (outcome, ...data) => {
    const presenter = makeHttpPresenter()
    presenter[outcome](...data)
    return presenter.viewModel
  }

  test('present found and saved data as ok with the data', () => {
    const data = {some: 'data'}
    for (const outcome of ['presentOrderPage', 'presentOrder', 'presentSavedOrder', 'presentUser', 'presentUsers'])
      assert.deepEqual(present(outcome, data), {status: 200, body: data}, outcome)
  })

  test('present removed order as no content', () => {
    assert.deepEqual(present('presentOrderRemoved', '1'), {status: 204, body: undefined})
  })

  test('present unknown order and user as not found', () => {
    assert.deepEqual(present('presentOrderNotFound', '1'), {status: 404, body: {message: 'Order "1" is not found', code: 'not-found'}})
    assert.deepEqual(present('presentUserNotFound', '2'), {status: 404, body: {message: 'User "2" is not found', code: 'not-found'}})
  })

  test('present invalid page query as bad request with its limits', () => {
    assert.deepEqual(present('presentInvalidPageQuery', {maxLimit: 50}), {
      status: 400,
      body: {message: 'Page query must have a non-negative integer offset and a limit from 1 to 50', code: 'invalid-page-query'},
    })
  })

  test('present invalid order as bad request with its invalid fields', () => {
    assert.deepEqual(present('presentInvalidOrder', {invalidFields: ['sum', 'shippingAddress']}), {
      status: 400,
      body: {message: 'Order has invalid fields: sum, shippingAddress', code: 'invalid-order'},
    })
  })

  test('present invalid user ids as bad request', () => {
    assert.deepEqual(present('presentInvalidUserIds'), {
      status: 400,
      body: {message: 'User ids must be a list of strings', code: 'invalid-user-ids'},
    })
  })

  test('fail to give a view model, when nothing was presented', () => {
    assert.throws(() => makeHttpPresenter().viewModel, 'The use case presented no outcome')
  })
})
