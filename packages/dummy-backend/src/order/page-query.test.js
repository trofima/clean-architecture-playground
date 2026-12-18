import {assert} from 'chai'
import {PageQuery} from './page-query.js'

suite('page query', () => {
  suite('is valid', () => {
    test('accept queries within the limits', () => {
      for (const query of [{offset: 0, limit: 1}, {offset: 10, limit: PageQuery.maxLimit}, {offset: 0, limit: 1, unknown: 'field'}])
        assert.isTrue(PageQuery.isValid(query), JSON.stringify(query))
    })

    test('reject queries breaking the limits', () => {
      const queries = [
        undefined,
        {offset: -1, limit: 1},
        {offset: 1.5, limit: 1},
        {offset: '0', limit: 1},
        {offset: NaN, limit: 1},
        {offset: 0, limit: 0},
        {offset: 0, limit: 101},
        {offset: 0, limit: 2.5},
        {limit: 1},
        {offset: 0},
      ]
      for (const query of queries)
        assert.isFalse(PageQuery.isValid(query), JSON.stringify(query))
    })
  })
})
