import {act, renderHook} from '@testing-library/react'
import {expect, it, vi} from 'vitest'
import {usePullToRefresh} from './use-pull-to-refresh'

it.each(['success', 'failure'])('shows the pull indicator only until refresh finishes with %s', async (outcome) => {
  let finish!: () => void
  const refresh = vi.fn(() => new Promise<void>((resolve, reject) => {
    finish = outcome === 'success' ? resolve : () => reject(new Error('Offline'))
  }))
  const {result, unmount} = renderHook(() => usePullToRefresh(refresh))
  expect(result.current.refreshing).toBe(false)
  let pending!: Promise<void>
  act(() => { pending = result.current.onRefresh() })
  expect(result.current.refreshing).toBe(true)
  await act(async () => {
    finish()
    if (outcome === 'success') await pending
    else await expect(pending).rejects.toThrow('Offline')
  })
  expect(result.current.refreshing).toBe(false)
  unmount()
})

it('uses the refresh action once the controller is initialized', async () => {
  const refresh = vi.fn(async () => {})
  const {result, rerender, unmount} = renderHook(
    (action: (() => Promise<void>) | undefined) => usePullToRefresh(action),
    {initialProps: undefined},
  )

  await act(() => result.current.onRefresh())
  expect(result.current.refreshing).toBe(false)
  rerender(refresh)
  await act(() => result.current.onRefresh())
  expect(refresh).toHaveBeenCalledOnce()
  unmount()
})
