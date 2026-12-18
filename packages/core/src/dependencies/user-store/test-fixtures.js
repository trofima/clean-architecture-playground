import {AsyncFunctionSpy} from '@borshch/utilities'

export class UserStoreMock {
  getUser = new AsyncFunctionSpy()
  getUsers = new AsyncFunctionSpy()
}
