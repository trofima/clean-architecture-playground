// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {createMemoryHistory, makeAppRouter} from './router'

describe('order router', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('resolves an order link with the decoded order ID', async () => {
    const router = makeAppRouter(createMemoryHistory())
    await router.push('/orders/a%20b')
    expect(router.currentRoute.value.name).toBe('order')
    expect(router.currentRoute.value.params.id).toBe('a b')
  })

  it('redirects unknown paths to / and restores saved scroll positions', async () => {
    const router = makeAppRouter(createMemoryHistory())
    await router.push('/unknown/path')
    expect(router.currentRoute.value.fullPath).toBe('/')

    const scroll = router.options.scrollBehavior!
    expect(scroll(router.currentRoute.value, router.currentRoute.value, {left: 0, top: 120})).toEqual({left: 0, top: 120})
    expect(scroll(router.currentRoute.value, router.currentRoute.value, null)).toEqual({top: 0})
  })
})
