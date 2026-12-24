import {expect, suite, test, vi} from 'vitest'
import {KitNavigator} from './navigator.js'

const setUp = (openedInApp = false) => {
  const goto = vi.fn().mockResolvedValue(undefined)
  const preloadCode = vi.fn().mockResolvedValue(undefined)
  const go = vi.fn()
  const window = Object.assign(new EventTarget(), {history: {go}})
  const page = {state: {openedInApp}}
  const navigator = new KitNavigator({goto, preloadCode, window, page})
  return {navigator, goto, preloadCode, go, window}
}

const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 0))
const link = () => ({type: 'link', to: {url: new URL('https://example.org/orders/2')}, cancel: vi.fn()})

suite('kit navigator', () => {
  test('preload the order route and remember where it was opened', async () => {
    const {navigator, goto, preloadCode} = setUp()
    await navigator.openOrder('a b')
    expect(preloadCode).toHaveBeenCalledWith('/orders/[id]')
    expect(goto).toHaveBeenCalledWith('/orders/a%20b', {state: {openedInApp: true}, persistState: true})
  })

  test('replace a direct link with the list on close', async () => {
    const {navigator, goto, preloadCode} = setUp()
    await navigator.close()
    expect(preloadCode).toHaveBeenCalledWith('/')
    expect(goto).toHaveBeenCalledWith('/', {replace: true})
  })

  test('close an order opened in the app through history, awaiting router completion', async () => {
    const {navigator, go} = setUp(true)
    const guard = vi.fn()
    navigator.guardLeaving(guard)
    const finished = vi.fn()
    const closed = navigator.close().then(finished)
    await vi.waitFor(() => expect(go).toHaveBeenCalledWith(-1))
    const {promise, resolve} = Promise.withResolvers()
    navigator.beforeNavigate({type: 'popstate', complete: promise})
    expect(guard).not.toHaveBeenCalled()
    await nextTurn()
    expect(finished).not.toHaveBeenCalled()
    resolve()
    await closed
    expect(finished).toHaveBeenCalledOnce()
  })

  test.each(['openOrder', 'close'])('propagate preload failure before %s', async (method) => {
    const {navigator, goto, preloadCode, go} = setUp(true)
    const error = new Error('Failed to load page')
    preloadCode.mockRejectedValue(error)
    await expect(navigator[method]('1')).rejects.toBe(error)
    expect(goto).not.toHaveBeenCalled()
    expect(go).not.toHaveBeenCalled()
  })

  test('repeat a confirmed traversal only after the router undoes the cancellation', async () => {
    const {navigator, go, window} = setUp()
    const guard = vi.fn().mockResolvedValue(true)
    navigator.guardLeaving(guard)
    const back = {type: 'popstate', delta: -2, cancel: vi.fn()}
    navigator.beforeNavigate(back)
    const other = link()
    navigator.beforeNavigate(other)
    expect(back.cancel).toHaveBeenCalledOnce()
    expect(other.cancel).toHaveBeenCalledOnce()
    expect(guard).toHaveBeenCalledOnce()
    await nextTurn()
    expect(go).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('popstate'))
    await vi.waitFor(() => expect(go).toHaveBeenCalledWith(-2))
  })

  test('keep a refused link cancelled and allow the next confirmed link', async () => {
    const {navigator, goto} = setUp()
    navigator.guardLeaving(vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true))
    const first = link()
    navigator.beforeNavigate(first)
    expect(first.cancel).toHaveBeenCalledOnce()
    await nextTurn()
    expect(goto).not.toHaveBeenCalled()
    const second = link()
    navigator.beforeNavigate(second)
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith(second.to.url, undefined))
  })

  test('release only the current guard and let core navigations and unloads through', () => {
    const {navigator} = setUp()
    const releaseOld = navigator.guardLeaving(vi.fn())
    const guard = vi.fn().mockResolvedValue(false)
    const release = navigator.guardLeaving(guard)
    releaseOld()
    const request = link()
    navigator.beforeNavigate({...request, type: 'goto'})
    navigator.beforeNavigate({...request, willUnload: true})
    expect(request.cancel).not.toHaveBeenCalled()
    navigator.beforeNavigate(request)
    expect(guard).toHaveBeenCalledOnce()
    release()
    navigator.beforeNavigate(request)
    expect(request.cancel).toHaveBeenCalledOnce()
  })
})
