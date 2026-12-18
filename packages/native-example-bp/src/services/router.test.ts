import {describe, expect, it, vi} from 'vitest'
import {FakeNavigation} from '../../test/fake-navigation.js'
import {settle} from '../../test/fixtures.js'
import {Router, matchRoute, titleOf, type Route} from './router.js'

describe('Router', () => {
  const makeRouter = (path: string, options?: {entriesBefore?: number}) => {
    const navigation = new FakeNavigation(path, options)
    const router = new Router(navigation.asNavigation())
    const routes: Route[] = []
    router.listen((route) => routes.push(route))
    return {navigation, router, routes}
  }

  // A guard answers and the navigation it held is repeated a task later
  const answer = () => new Promise((resolve) => setTimeout(resolve, 10))

  describe('matching', () => {
    it.each([
      ['http://localhost/', {name: 'orderList', params: {}}],
      ['http://localhost/order/1', {name: 'order', params: {id: '1'}}],
      ['http://localhost/order/a%20b', {name: 'order', params: {id: 'a b'}}],
      ['http://localhost/order', undefined],
      ['http://localhost/order/1/more', undefined],
      ['http://localhost/unknown', undefined],
    ])('matches %s', (url, route) => {
      expect(matchRoute(url)).toEqual(route)
    })

    it('titles routes', () => {
      expect(titleOf({name: 'orderList', params: {}})).toBe('Order List')
      expect(titleOf({name: 'order', params: {id: '7'}})).toBe('Order #7')
    })
  })

  describe('routing', () => {
    it('starts at the route of the loaded url', () => {
      expect(makeRouter('/order/a%20b').router.route).toEqual({name: 'order', params: {id: 'a b'}})
    })

    it('replaces an unknown url the app is loaded at with the list', () => {
      const {navigation, router} = makeRouter('/unknown', {entriesBefore: 1})

      expect(router.route).toEqual({name: 'orderList', params: {}})
      expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/', index: 1})
    })

    it('tells listeners the routes of navigations', async () => {
      const {navigation, routes} = makeRouter('/')

      await navigation.navigate('/order/1').finished
      await navigation.back().finished

      expect(routes).toEqual([{name: 'order', params: {id: '1'}}, {name: 'orderList', params: {}}])
    })

    it('redirects navigations to unknown urls to the list, replacing them', async () => {
      const {navigation, router} = makeRouter('/order/1')

      navigation.navigate('/unknown')
      await settle()

      expect(router.route.name).toBe('orderList')
      expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/', index: 1})
    })

    it('finishes navigations once listeners render the route', async () => {
      const {navigation, router} = makeRouter('/')
      let rendered = false
      router.listen(() => new Promise((resolve) => setTimeout(() => resolve(rendered = true))))

      await navigation.navigate('/order/1').finished

      expect(rendered).toBe(true)
    })

    it('stops telling a listener, which stopped listening', async () => {
      const {navigation, router} = makeRouter('/')
      const listener = vi.fn()
      const stop = router.listen(listener)

      stop()
      await navigation.navigate('/order/1').finished

      expect(listener).not.toHaveBeenCalled()
    })

    it('opens orders', async () => {
      const {navigation, router} = makeRouter('/')

      await router.openOrder('a b')

      expect(router.route).toEqual({name: 'order', params: {id: 'a b'}})
      expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/order/a%20b', index: 1})
    })

    it('goes back on closing to where the order was opened from', async () => {
      const {navigation, router} = makeRouter('/')
      await router.openOrder('1')

      await router.close()

      expect(router.route.name).toBe('orderList')
      expect(navigation.currentEntry.index).toBe(0)
    })

    it('goes back on closing to where the order was opened from, after a reload', async () => {
      const {navigation, router} = makeRouter('/')
      await router.openOrder('1')

      const reloaded = new Router(navigation.asNavigation())
      await reloaded.close()

      expect(reloaded.route.name).toBe('orderList')
      expect(navigation.currentEntry.index).toBe(0)
    })

    it('replaces an order opened directly with the list on closing, staying in the app', async () => {
      const {navigation, router} = makeRouter('/order/1', {entriesBefore: 1})

      await router.close()

      expect(router.route.name).toBe('orderList')
      expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/', index: 1})
    })
  })

  describe('leave guards', () => {
    const setupGuarded = async (guard: () => Promise<boolean>) => {
      const setup = makeRouter('/')
      await setup.router.openOrder('1')
      const release = setup.router.guardLeave(guard)
      return {...setup, release}
    }

    it('hold a navigation until they agree, then repeat it', async () => {
      let agree!: (agreed: boolean) => void
      const {navigation, router} = await setupGuarded(() => new Promise((resolve) => agree = resolve))

      navigation.back()
      await answer()
      expect(router.route.name).toBe('order')

      agree(true)
      await answer()
      expect(router.route.name).toBe('orderList')
      expect(navigation.currentEntry.index).toBe(0)
    })

    it('cancel a navigation they refuse', async () => {
      const {navigation, router} = await setupGuarded(async () => false)

      navigation.back()
      await answer()

      expect(router.route.name).toBe('order')
      expect(navigation.currentEntry).toMatchObject({url: 'http://localhost/order/1', index: 1})
    })

    it('repeat a link navigation to its url, as a new entry', async () => {
      const {navigation, router} = await setupGuarded(async () => true)

      navigation.navigate('/order/2')
      await answer()

      expect(router.route).toEqual({name: 'order', params: {id: '2'}})
      expect(navigation.currentEntry.index).toBe(2)
    })

    it('repeat a replacing navigation as a replacing one', async () => {
      const {navigation, router} = await setupGuarded(async () => true)

      navigation.navigate('/order/2', {history: 'replace'})
      await answer()

      expect(router.route).toEqual({name: 'order', params: {id: '2'}})
      expect(navigation.length).toBe(2)
    })

    it('ask once for navigations while deciding', async () => {
      const guard = vi.fn(() => new Promise<boolean>(() => {}))
      const {navigation} = await setupGuarded(guard)

      navigation.back()
      navigation.back()
      await answer()

      expect(guard).toHaveBeenCalledOnce()
    })

    it('ask again after deciding', async () => {
      const guard = vi.fn(async () => false)
      const {navigation} = await setupGuarded(guard)

      navigation.back()
      await answer()
      navigation.back()
      await answer()

      expect(guard).toHaveBeenCalledTimes(2)
    })

    it('let the app\'s own navigations through, as it has decided on them', async () => {
      const guard = vi.fn(async () => false)
      const {router} = await setupGuarded(guard)

      await router.close()
      await router.openOrder('2')

      expect(guard).not.toHaveBeenCalled()
      expect(router.route).toEqual({name: 'order', params: {id: '2'}})
    })

    it('let navigations, which cannot be cancelled, through', async () => {
      const guard = vi.fn(async () => false)
      const {navigation, router} = await setupGuarded(guard)
      navigation.cancelable = false

      await navigation.back().finished

      expect(guard).not.toHaveBeenCalled()
      expect(router.route.name).toBe('orderList')
    })

    it('stop guarding once released', async () => {
      const {navigation, router, release} = await setupGuarded(async () => false)

      release()
      await navigation.back().finished

      expect(router.route.name).toBe('orderList')
    })

    it('keep the latest guard, when an earlier one is released', async () => {
      const latest = vi.fn(async () => false)
      const {navigation, router, release} = await setupGuarded(async () => true)
      router.guardLeave(latest)

      release()
      navigation.back()
      await answer()

      expect(latest).toHaveBeenCalledOnce()
      expect(router.route.name).toBe('order')
    })
  })
})
