import {AsyncFunctionSpy} from '@borshch/utilities'
import {OrderPage} from './order-page.js'

export class OrderStoreMock {
  getOrder = new AsyncFunctionSpy()
  listOrders = new AsyncFunctionSpy()
  // Saves what it is given, unless told otherwise
  saveOrder = new AsyncFunctionSpy((order) => order)
  removeOrder = new AsyncFunctionSpy()
}

export const OrderPageStub = {
  make: ({list = [], total = list.length} = {}) => OrderPage.make({list, total}),

  makeCorrupted: (page = {}) => ({list: [], total: page.list?.length ?? 0, ...page}),
}
