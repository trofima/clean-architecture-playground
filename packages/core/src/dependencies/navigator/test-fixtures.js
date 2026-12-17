import {AsyncFunctionSpy} from '@borshch/utilities'

export class NavigatorMock {
  openOrder = new AsyncFunctionSpy()
  close = new AsyncFunctionSpy()
}
