import {DomainError} from '@clean-architecture-playground/domain'

// Domain only says a record breaks its rules. Read from a store, that means the store sent bad data
export const readRecord = (make, data, StoreError) => {
  try {
    return make(data)
  } catch (error) {
    if (!(error instanceof DomainError)) throw error
    throw new StoreError(error.message, {code: error.code, cause: error})
  }
}
