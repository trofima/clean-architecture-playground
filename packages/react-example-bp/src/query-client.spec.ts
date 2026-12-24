import {expect, it} from 'vitest'
import {BackendError} from '@/orders/data-access/orders-api'
import {makeQueryClient} from './query-client'

it('retries a query twice, and only when the backend is unreachable', () => {
  const retry = makeQueryClient().getDefaultOptions().queries?.retry as (failureCount: number, error: Error) => boolean
  const unreachable = new BackendError('The backend is unreachable', {code: 'unreachable'})

  expect(retry(0, unreachable)).toBe(true)
  expect(retry(1, unreachable)).toBe(true)
  expect(retry(2, unreachable)).toBe(false)
  expect(retry(0, new BackendError('Order "9" is not found', {code: 'not-found'}))).toBe(false)
})
