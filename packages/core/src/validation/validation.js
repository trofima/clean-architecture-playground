export const isString = (value) => typeof value === 'string'

export const isNonBlankString = (value) => isString(value) && value.trim() !== ''

export const isNonNegativeNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0

export const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0

export const isPositiveInteger = (value) => Number.isInteger(value) && value > 0

export const isIsoDate = (value) => isString(value) && !Number.isNaN(Date.parse(value))
  && new Date(value).toISOString() === value

export const oneOf = (...allowed) => (value) => allowed.includes(value)

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export const findInvalidFields = (data, shape) => Object.keys(shape).filter((field) => !shape[field](data[field]))

export const findViolatedConstraints = (data, constraints) =>
  Object.keys(constraints).filter((constraint) => !constraints[constraint](data))

export const pickFields = (data, shape) => Object.fromEntries(Object.keys(shape).map((field) => [field, data[field]]))
