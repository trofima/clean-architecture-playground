import {FunctionSpy} from '@borshch/utilities'

export class PresenterMock {
  presentOrderPage = new FunctionSpy()
  presentInvalidPageQuery = new FunctionSpy()
  presentOrder = new FunctionSpy()
  presentOrderNotFound = new FunctionSpy()
  presentSavedOrder = new FunctionSpy()
  presentInvalidOrder = new FunctionSpy()
  presentOrderRemoved = new FunctionSpy()
  presentUser = new FunctionSpy()
  presentUserNotFound = new FunctionSpy()
  presentUsers = new FunctionSpy()
  presentInvalidUserIds = new FunctionSpy()
}
