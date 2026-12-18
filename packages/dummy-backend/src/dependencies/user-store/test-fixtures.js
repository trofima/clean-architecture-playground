import {AsyncFunctionSpy} from '@borshch/utilities'

export class UserStoreMock {
  findUser = new AsyncFunctionSpy()
  findUsers = new AsyncFunctionSpy()
}
