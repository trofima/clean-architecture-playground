import {describe, expect, it} from 'vitest'
import {formatDate, formatSum} from './formatters.js'

// The test scripts run in the en-US locale and UTC time zone (see package.json)
describe('formatters', () => {
  it.each([
    ['2023-11-12T08:12:01.010Z', 'Nov 12, 2023, 8:12 AM'],
    ['2024-12-24T17:57:03.444Z', 'Dec 24, 2024, 5:57 PM'],
    ['', ''],
  ])('format date %j', (isoDate, formatted) => {
    expect(formatDate(isoDate)).toBe(formatted)
  })

  it.each([
    [0, '$0.00'],
    [1.123, '$1.12'],
    [1.125, '$1.13'],
    [1234.5, '$1,234.50'],
  ])('format sum %d', (sum, formatted) => {
    expect(formatSum(sum)).toBe(formatted)
  })
})
