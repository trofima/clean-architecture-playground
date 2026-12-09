import {AsyncFunctionSpy} from '@borshch/utilities'

export class NavigatorMock {
  open = new AsyncFunctionSpy()
  openModal = new AsyncFunctionSpy()
  close = new AsyncFunctionSpy()
}
