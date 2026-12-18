import {UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {assertPresented, setupBackend} from '../../test-fixtures.js'

suite('get user', () => {

  test('present the user from store', async () => {
    const {backend, userStore, presenter} = setupBackend()
    const user = UserRecordStub.make({id: '1'})
    userStore.findUser.for('1').returns(user)

    await backend.getUser('1')

    assertPresented(presenter, 'presentUser', user)
  })

  test('present unknown user', async () => {
    const {backend, presenter} = setupBackend()

    await backend.getUser('1')

    assertPresented(presenter, 'presentUserNotFound', '1')
  })
})
