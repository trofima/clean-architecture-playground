import {assert} from 'chai'
import {join} from 'node:path'
import {UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {JsonUserStore} from './json-user-store.js'
import {makeTemporaryDirectory, writeJson} from './test-fixtures.js'

suite('json user store', () => {
  const users = ['1', '2', '3'].map((id) => UserRecordStub.make({id}))
  let directory, store
  setup(async () => {
    directory = await makeTemporaryDirectory()
    const path = join(directory.path, 'users.json')
    await writeJson(path, users)
    store = new JsonUserStore(path)
  })
  teardown(() => directory.remove())

  test('find a user', async () => {
    assert.deepEqual(await store.findUser('2'), users[1])
    assert.isUndefined(await store.findUser('4'))
  })

  test('find users, skipping unknown ids', async () => {
    assert.deepEqual(await store.findUsers(['3', '1', '4']), [users[0], users[2]])
  })
})
