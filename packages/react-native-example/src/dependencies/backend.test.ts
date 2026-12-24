import {expect, it} from 'vitest'
import {resolveBackendUrl} from './backend'

it.each([
  ['', 'android', 'http://10.0.2.2:3001/api'],
  ['', 'ios', 'http://localhost:3001/api'],
  ['https://example.org/api///', 'android', 'https://example.org/api'],
] as const)('resolves "%s" on %s to %s', (url, platform, expected) => {
  expect(resolveBackendUrl(url, platform)).toBe(expected)
})
