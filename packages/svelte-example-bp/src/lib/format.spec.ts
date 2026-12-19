import {describe, expect, it} from 'vitest'
import {formatDate, formatSum} from './format.ts'

describe('formatDate', () => {
  it('shows the date as stored, in UTC, to the minute', () => {
    expect(formatDate('2023-11-12T08:12:45.123Z')).toBe('2023-11-12, 08:12')
  })

  it('shows nothing for no date', () => {
    expect(formatDate('')).toBe('')
  })
})

describe('formatSum', () => {
  it.each([
    [395.95, '$395.95'],
    [1234.5, '$1,234.50'],
    [0, '$0.00'],
  ])('shows %d in US dollars as %s', (sum, shown) => {
    expect(formatSum(sum)).toBe(shown)
  })
})
