import {AsyncFunctionSpy} from '@borshch/utilities'

export class PrompterMock {
  confirm = new AsyncFunctionSpy()
}
