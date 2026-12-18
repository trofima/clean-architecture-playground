import {UserRecord} from './user-record.js'

export const UserRecordStub = {
  make: ({id = 'userId', name = 'User Name', billingAddress = ''} = {}) => UserRecord.make({id, name, billingAddress}),

  makeCorrupted: (record = {}) => ({...UserRecordStub.make(), ...record}),
}
