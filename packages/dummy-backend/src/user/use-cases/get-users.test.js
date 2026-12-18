import {assert} from 'chai'
import {UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('get users', () => {

  test('present the users found in store', async () => {
    const {backend, userStore, presenter} = setupBackend()
    const users = [UserRecordStub.make({id: '1'}), UserRecordStub.make({id: '2'})]
    userStore.findUsers.returns(users)

    await backend.getUsers(['1', '2', '3'])

    assert.deepEqual(userStore.findUsers.lastCall, [['1', '2', '3']])
    assertPresented(presenter, 'presentUsers', users)
  })

  ;[undefined, '1', [1], {}].forEach((ids) => {
    test(`present ids, which are not a list of strings: ${JSON.stringify(ids)}`, async () => {
      const {backend, userStore, presenter} = setupBackend()

      await backend.getUsers(ids)

      assertPresented(presenter, 'presentInvalidUserIds')
      assert.isFalse(userStore.findUsers.called)
    })
  })
})
