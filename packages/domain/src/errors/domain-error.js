// Thrown when data breaks a business rule. Each application decides what that means for it
export class DomainError extends Error {
  constructor(message, {code, cause} = {}) {
    super(message, {cause})
    this.code = code
  }

  static invalidRecord = (name, reason) =>
    new DomainError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
}
