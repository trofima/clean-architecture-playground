import * as v from 'valibot'

export const PageQuery = {
  maxLimit: 100,

  isValid: (query) => v.is(schema, query),
}

const schema = v.object({
  offset: v.pipe(v.number(), v.integer(), v.minValue(0)),
  limit: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(PageQuery.maxLimit)),
})
