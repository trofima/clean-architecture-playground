// Records

export type IsoDate = string

export type PaymentStatus = 'paid' | 'unpaid'

export type FulfillmentStatus = 'pending' | 'fulfilled'

export type OrderRecord = {
  id: string
  createdDate: IsoDate
  updatedDate: IsoDate
  user: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export declare const OrderRecord: {
  paymentStatuses: PaymentStatus[]
  fulfillmentStatuses: FulfillmentStatus[]
  make(record: unknown): OrderRecord
  isValidField(name: keyof OrderRecord, value: unknown): boolean
}

export type UserRecord = {
  id: string
  name: string
  billingAddress: string
}

export declare const UserRecord: {
  make(record: unknown): UserRecord
  makeList(records: unknown): UserRecord[]
}

// Errors

export declare class DomainError extends Error {
  constructor(message: string, options?: {code?: string, cause?: unknown, invalidFields?: string[]})
  code?: string
  // Set for invalid records: the fields breaking the rules, none when the record is not an object
  invalidFields?: string[]
  static invalidRecord(name: string, invalidFields: string[]): DomainError
}
