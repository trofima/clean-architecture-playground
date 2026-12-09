import {AsyncFunctionSpy} from '@borshch/utilities'

export class NotifierMock {
  showNotification = new AsyncFunctionSpy()
  confirm = new AsyncFunctionSpy()
}
