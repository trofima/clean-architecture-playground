// Thrown when data breaks a business rule. Each application decides what that means for it
export class DomainError extends Error {
  constructor(message, {code, cause, invalidFields} = {}) {
    super(message, {cause})
    this.code = code
    this.invalidFields = invalidFields
  }

  // No invalid fields: the record is not even an object
  static invalidRecord = (name, invalidFields) => new DomainError(
    `Invalid ${name} record: ${invalidFields.length ? `has invalid fields: ${invalidFields.join(', ')}` : 'is not an object'}`,
    {code: 'invalid-record', invalidFields},
  )
}
