import * as v from 'valibot'
import {DomainError} from './errors/domain-error.js'

export const parseRecord = (name, schema, record) => {
  const result = v.safeParse(schema, record)
  if (result.success) return result.output
  const invalidFields = [...new Set(result.issues.flatMap(({path}) => path?.[0]?.key ?? []))]
  throw DomainError.invalidRecord(name, invalidFields.length ? `has invalid fields: ${invalidFields.join(', ')}` : 'is not an object')
}
