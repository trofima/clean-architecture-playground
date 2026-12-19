import {assert} from 'chai'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './user-store.js'

suite('HttpUserStore', () => {
  test('get a user by its id', async () => {
    const fetch = makeFakeFetch(() => json(users[0]))
    const store = new HttpUserStore(fetch, '/backend')

    assert.deepEqual(await store.getUser('1'), users[0])
    assert.deepEqual(fetch.urls, ['/backend/users/1'])
  })

  test('get users by their ids', async () => {
    const fetch = makeFakeFetch(() => json(users))
    const store = new HttpUserStore(fetch, '/backend')

    assert.deepEqual(await store.getUsers(['1', '2']), users)
    assert.deepEqual(fetch.urls, ['/backend/users?ids=1%2C2'])
  })

  test('fail as the backend tells', async () => {
    const store = new HttpUserStore(makeFakeFetch(() => json({message: 'User "11" is not found', code: 'not-found'}, 404)))

    const error = await store.getUser('11').catch((reason) => reason)
    assert.instanceOf(error, UserStoreError)
    assert.equal(error.message, 'User "11" is not found')
    assert.equal(error.code, 'not-found')
  })

  test('pass the abort signal to fetch', async () => {
    const fetch = makeFakeFetch(() => json(users))
    const {signal} = new AbortController()

    await new HttpUserStore(fetch).getUsers(['1'], {signal})
    assert.strictEqual(fetch.signals[0], signal)
  })
})

const makeFakeFetch = (respond) => {
  const fetch = async (url, init) => {
    fetch.urls.push(url)
    fetch.signals.push(init.signal)
    return respond(url, init)
  }
  fetch.urls = []
  fetch.signals = []
  return fetch
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

const users = [
  {id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48'},
  {id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'},
]
