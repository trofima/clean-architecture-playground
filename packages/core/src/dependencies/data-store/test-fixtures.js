import {AsyncFunctionSpy} from '@borshch/utilities'
import {OrderRecord} from './order-record.js'

export class DataStoreMock {
  get = new AsyncFunctionSpy()
  set = new AsyncFunctionSpy()
  remove = new AsyncFunctionSpy()
}

export const makeDummyOrders = (count) => Array(count).fill(undefined).map(OrderRecord.make)
