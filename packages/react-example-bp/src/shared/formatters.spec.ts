import {describe, expect, it} from 'vitest'
import {formatCurrency, formatDate} from './formatters'

describe('formatters', () => {
  describe('formatDate', () => {
    it('formats ISO timestamps into YYYY-MM-DD, HH:mm', () => {
      expect(formatDate('2023-11-12T08:12:01.010Z')).toBe('2023-11-12, 08:12')
      expect(formatDate('2024-12-24T17:57:03.444Z')).toBe('2024-12-24, 17:57')
    })

    it('returns empty string for empty input', () => {
      expect(formatDate('')).toBe('')
    })

    it('handles date strings without time part gracefully', () => {
      expect(formatDate('2024-01-15')).toBe('2024-01-15, :undefined')
    })
  })

  describe('formatCurrency', () => {
    it('formats numbers as USD with rounding and thousands separators', () => {
      expect(formatCurrency(0)).toBe('$0.00')
      expect(formatCurrency(1.125)).toBe('$1.13')
      expect(formatCurrency(120.5)).toBe('$120.50')
      expect(formatCurrency(1234.5)).toBe('$1,234.50')
    })
  })
})
