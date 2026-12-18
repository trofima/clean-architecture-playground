import {OrderRecord, UserRecord, DomainError, type PaymentStatus, type FulfillmentStatus} from 'domain'

// Records

const orderRecord: OrderRecord = OrderRecord.make({})
const paymentStatuses: PaymentStatus[] = OrderRecord.paymentStatuses
const fulfillmentStatuses: FulfillmentStatus[] = OrderRecord.fulfillmentStatuses
// @ts-expect-error status has a closed set of values
orderRecord.paymentStatus = 'refunded'
const isValidAddress: boolean = OrderRecord.isValidField('shippingAddress', '')
// @ts-expect-error not an order field
OrderRecord.isValidField('address', '')
const userRecord: UserRecord = UserRecord.make({})
const userRecords: UserRecord[] = UserRecord.makeList([])
void [isValidAddress, paymentStatuses, fulfillmentStatuses, userRecord, userRecords]

// Errors

const error: Error = DomainError.invalidRecord('record', ['field'])
const invalidFields: string[] | undefined = DomainError.invalidRecord('record', []).invalidFields
const code: string | undefined = new DomainError('message', {code: 'code'}).code
void [error, code, invalidFields]
