import {expect, suite, test} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './user-store.js'
import {jsonResponse, makeFetchMock, requestsOf} from './test-fixtures.js'

suite('http user store', () => {
  test('get a user by its id', async () => {
    const fetch = makeFetchMock(() => jsonResponse(users[0]))
    const store = new HttpUserStore(fetch, '/backend')

    expect(await store.getUser('1')).toEqual(users[0])
    expect(requestsOf(fetch)).toEqual([{url: '/backend/users/1', method: 'GET', body: undefined}])
  })

  test('get users by their ids', async () => {
    const fetch = makeFetchMock(() => jsonResponse(users))
    const store = new HttpUserStore(fetch, '/backend')

    expect(await store.getUsers(['1', '2'])).toEqual(users)
    expect(requestsOf(fetch)[0].url).toBe('/backend/users?ids=1%2C2')
  })

  test('fail as the backend tells', async () => {
    const store = new HttpUserStore(makeFetchMock(() =>
      jsonResponse({message: 'User "11" is not found', code: 'not-found'}, 404)))

    const error = await store.getUser('11').catch((reason) => reason)

    expect(error).toBeInstanceOf(UserStoreError)
    expect(error.message).toBe('User "11" is not found')
    expect(error.code).toBe('not-found')
  })

  test('pass the abort signal to fetch', async () => {
    const fetch = makeFetchMock(() => jsonResponse(users))
    const {signal} = new AbortController()

    await new HttpUserStore(fetch).getUsers(['1'], {signal})

    expect(fetch.mock.calls[0][1].signal).toBe(signal)
  })
})

const users = [
  {id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48'},
  {id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'},
]
