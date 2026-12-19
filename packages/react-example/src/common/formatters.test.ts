import {assert, describe, it} from 'vitest'
import {formatDate, formatSum} from './formatters'

describe('formatDate', () => {
  it('returns empty string for empty input', () => {
    assert.equal(formatDate(''), '')
  })

  it('formats ISO timestamps as YYYY-MM-DD, HH:mm', () => {
    assert.equal(formatDate('2023-11-12T08:12:01.010Z'), '2023-11-12, 08:12')
    assert.equal(formatDate('2024-12-24T17:57:03.444Z'), '2024-12-24, 17:57')
  })

  it('handles date strings without a time part', () => {
    assert.equal(formatDate('2024-01-01'), '2024-01-01, :undefined')
  })
})

describe('formatSum', () => {
  it('formats numbers as USD currency with rounding', () => {
    assert.equal(formatSum(0), '$0.00')
    assert.equal(formatSum(1.123), '$1.12')
    assert.equal(formatSum(1.125), '$1.13')
    assert.equal(formatSum(1234.5), '$1,234.50')
  })
})
