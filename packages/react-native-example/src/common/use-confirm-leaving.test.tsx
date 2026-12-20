import {act, cleanup, render, waitFor} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {useConfirmLeaving} from './use-confirm-leaving'

type PreventRemoveCallback = (event: {repeat: () => void}) => void

const prevention = {
  active: false,
  callback: undefined as PreventRemoveCallback | undefined,
}

vi.mock('expo-router', () => ({
  usePreventRemove: (enabled: boolean, callback: PreventRemoveCallback) => {
    prevention.active = enabled
    prevention.callback = callback
    return () => {
      prevention.active = false
    }
  },
}))

type Confirm = (() => Promise<boolean>) | undefined

const OrderScreen = ({needsConfirmation, confirm}: {needsConfirmation: boolean, confirm: Confirm}) => {
  useConfirmLeaving(needsConfirmation, confirm)
  return null
}

const renderLeaving = (confirm: Confirm, needsConfirmation = true) => {
  let screen: 'home' | 'order' = 'order'
  const {rerender, unmount} = render(<OrderScreen needsConfirmation={needsConfirmation} confirm={confirm} />)

  const attemptLeave = () => {
    if (screen !== 'order') return
    if (!prevention.active) {
      screen = 'home'
      unmount()
      return
    }
    prevention.callback?.({repeat: attemptLeave})
  }

  return {
    tryLeaving: () => act(attemptLeave),
    currentScreen: () => screen,
    changeConfirm: (next: Confirm) => rerender(<OrderScreen needsConfirmation={needsConfirmation} confirm={next} />),
  }
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)))

describe('useConfirmLeaving', () => {
  afterEach(() => {
    cleanup()
    prevention.active = false
    prevention.callback = undefined
  })

  it('leaves when confirmed', async () => {
    const confirm = vi.fn(async () => true)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('leaves without asking when confirmation is not needed', async () => {
    const confirm = vi.fn(async () => false)
    const {tryLeaving, currentScreen} = renderLeaving(confirm, false)

    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).not.toHaveBeenCalled()
  })

  it('stays when not confirmed', async () => {
    const confirm = vi.fn(async () => false)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    await settle()

    expect(confirm).toHaveBeenCalledOnce()
    expect(currentScreen()).toBe('order')
  })

  it('asks once while a confirmation is in progress', async () => {
    let answer: (confirmed: boolean) => void = () => {}
    const confirm = vi.fn(() => new Promise<boolean>((resolve) => {
      answer = resolve
    }))
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    tryLeaving()
    expect(confirm).toHaveBeenCalledOnce()

    answer(true)
    await waitFor(() => expect(currentScreen()).toBe('home'))
  })

  it('asks again after declining', async () => {
    const confirm = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    await settle()
    expect(currentScreen()).toBe('order')

    tryLeaving()
    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('stays without asking until confirm is available', async () => {
    const {tryLeaving, currentScreen} = renderLeaving(undefined)

    tryLeaving()
    await settle()

    expect(currentScreen()).toBe('order')
  })

  it('asks the latest confirm', async () => {
    const first = vi.fn(async () => false)
    const latest = vi.fn(async () => true)
    const {tryLeaving, currentScreen, changeConfirm} = renderLeaving(first)

    changeConfirm(latest)
    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(first).not.toHaveBeenCalled()
  })
})
