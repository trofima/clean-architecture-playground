import {AsyncFunctionSpy} from '@borshch/utilities'

export class NotifierMock {
  notify = new AsyncFunctionSpy()
}
