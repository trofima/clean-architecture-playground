import {AsyncFunctionSpy} from '@borshch/utilities'

export class OrderStoreMock {
  listOrders = new AsyncFunctionSpy()
  findOrder = new AsyncFunctionSpy()
  saveOrder = new AsyncFunctionSpy()
  removeOrder = new AsyncFunctionSpy()
}
