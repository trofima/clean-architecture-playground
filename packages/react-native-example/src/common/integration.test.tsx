import {act, cleanup, render, screen} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import type {PresentationContainer} from '@clean-architecture-playground/core'
import {useIntegration} from './integration'

describe('useIntegration', () => {
  afterEach(() => cleanup())

  it('presents initial state, subscribes to updates, calls initialize, and disposes on unmount', () => {
    type Model = {count: number}
    const unsubscribe = vi.fn()
    const presentation = {
      get: vi.fn(() => ({count: 1})),
      subscribe: vi.fn(() => unsubscribe),
      unsubscribe: vi.fn(),
    } as unknown as PresentationContainer<Model>
    const initialize = vi.fn()
    const dispose = vi.fn()

    const Probe = () => {
      const {viewModel} = useIntegration(() => ({
        controller: {initialize},
        presentation: presentation,
        present: ({count}) => `count:${count}`,
        dispose,
      }))
      return <div>{viewModel ?? 'empty'}</div>
    }

    const {unmount} = render(<Probe />)
    expect(screen.getByText('count:1').textContent).toBe('count:1')
    expect(initialize).toHaveBeenCalledOnce()

    const [[subscriber]] = vi.mocked(presentation.subscribe).mock.calls as unknown as [[(next: Model) => void]]
    act(() => subscriber({count: 2}))
    expect(screen.getByText('count:2').textContent).toBe('count:2')

    unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledOnce()
  })
})
