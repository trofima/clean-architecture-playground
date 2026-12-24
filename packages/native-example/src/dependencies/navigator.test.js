import {assert} from 'chai'
import {AppNavigator, matchRoute} from './navigator.js'

suite('AppNavigator', () => {
  test('match routes with their params', () => {
    assert.deepEqual(matchRoute('http://localhost/order/1'), {name: 'order', params: {id: '1'}})
    assert.deepEqual(matchRoute('http://localhost/order/a%20b'), {name: 'order', params: {id: 'a b'}})
    assert.deepEqual(matchRoute('http://localhost/'), {name: 'orderList', params: {}})
    assert.isUndefined(matchRoute('http://localhost/order'))
    assert.isUndefined(matchRoute('http://localhost/unknown'))
  })

  test('redirect an unknown url the app is loaded at to the list', async () => {
    const navigation = makeFakeNavigation('/unknown', {previousEntries: 1})
    const navigator = new AppNavigator(navigation)

    assert.equal(navigator.route.name, 'orderList')
    assert.equal(navigation.currentEntry.url, 'http://localhost/')
    assert.equal(navigation.currentEntry.index, 1, 'replacing the unknown entry')
  })

  test('redirect navigations to unknown urls to the list', async () => {
    const navigation = makeFakeNavigation('/order/1')
    const navigator = new AppNavigator(navigation)
    const routes = []
    navigator.subscribe(({name}) => routes.push(name))

    navigation.navigate('/unknown')
    await settle()
    assert.deepEqual(routes, ['order', 'orderList'])
    assert.equal(navigation.currentEntry.url, 'http://localhost/')
    assert.equal(navigation.currentEntry.index, 1, 'replacing the unknown entry')
  })

  test('send the current route and subsequent changes only until the subscriber disconnects', async () => {
    const navigator = new AppNavigator(makeFakeNavigation('/'))
    const routes = []
    const unsubscribe = navigator.subscribe(({name, params}) => routes.push({name, params}))

    await navigator.openOrder('a b')
    unsubscribe()
    await navigator.close()
    assert.deepEqual(routes, [{name: 'orderList', params: {}}, {name: 'order', params: {id: 'a b'}}])
  })

  test('wait for subscribers to render the route', async () => {
    const navigator = new AppNavigator(makeFakeNavigation('/'))
    let rendered = false
    navigator.subscribe(() => new Promise((resolve) => setTimeout(() => resolve(rendered = true))))
    rendered = false

    await navigator.openOrder('1')
    assert.isTrue(rendered)
  })

  test('go back on close to where the order was opened from', async () => {
    const navigation = makeFakeNavigation('/')
    const navigator = new AppNavigator(navigation)

    await navigator.openOrder('1')
    await navigator.close()
    assert.equal(navigator.route.name, 'orderList')
    assert.equal(navigation.currentEntry.index, 0)
  })

  test('go back on close to where the order was opened from after a reload', async () => {
    const navigation = makeFakeNavigation('/')
    await new AppNavigator(navigation).openOrder('1')

    const reloaded = new AppNavigator(navigation)
    await reloaded.close()
    assert.equal(reloaded.route.name, 'orderList')
    assert.equal(navigation.currentEntry.index, 0)
  })

  test('replace an order opened directly with the list on close, without leaving the app', async () => {
    const navigation = makeFakeNavigation('/order/1', {previousEntries: 1})
    const navigator = new AppNavigator(navigation)

    await navigator.close()
    assert.equal(navigator.route.name, 'orderList')
    assert.equal(navigation.currentEntry.url, 'http://localhost/')
    assert.equal(navigation.currentEntry.index, 1)
  })

  suite('leaving guards', () => {
    test('hold a navigation until they agree, then repeat it', async () => {
      const navigation = makeFakeNavigation('/')
      const navigator = new AppNavigator(navigation)
      await navigator.openOrder('1')
      let agree
      navigator.guardLeaving(() => new Promise((resolve) => agree = resolve))

      navigation.back().finished.catch(() => {})
      await settle()
      assert.equal(navigator.route.name, 'order', 'held while the guard decides')

      agree(true)
      await settle()
      assert.equal(navigator.route.name, 'orderList')
      assert.equal(navigation.currentEntry.index, 0)
    })

    test('cancel a navigation they refuse', async () => {
      const navigation = makeFakeNavigation('/')
      const navigator = new AppNavigator(navigation)
      await navigator.openOrder('1')
      navigator.guardLeaving(async () => false)

      navigation.back().finished.catch(() => {})
      await settle()
      assert.equal(navigator.route.name, 'order')
      assert.equal(navigation.currentEntry.url, 'http://localhost/order/1')
    })

    test('repeat a link navigation to its url', async () => {
      const navigation = makeFakeNavigation('/order/1')
      const navigator = new AppNavigator(navigation)
      navigator.guardLeaving(async () => true)

      navigation.navigate('/order/2').finished.catch(() => {})
      await settle()
      assert.deepEqual(navigator.route, {name: 'order', params: {id: '2'}})
      assert.equal(navigation.currentEntry.index, 1)
    })

    test('ask once for navigations while deciding', async () => {
      const navigation = makeFakeNavigation('/')
      const navigator = new AppNavigator(navigation)
      await navigator.openOrder('1')
      let asked = 0
      navigator.guardLeaving(() => new Promise(() => asked++))

      navigation.back().finished.catch(() => {})
      navigation.back().finished.catch(() => {})
      await settle()
      assert.equal(asked, 1)
    })

    test('let navigations of core through, as core has decided on them', async () => {
      const navigation = makeFakeNavigation('/')
      const navigator = new AppNavigator(navigation)
      await navigator.openOrder('1')
      let asked = 0
      navigator.guardLeaving(async () => ++asked && false)

      await navigator.close()
      await navigator.openOrder('2')
      assert.equal(asked, 0)
      assert.deepEqual(navigator.route, {name: 'order', params: {id: '2'}})
    })

    test('stop guarding once released', async () => {
      const navigation = makeFakeNavigation('/')
      const navigator = new AppNavigator(navigation)
      await navigator.openOrder('1')
      const release = navigator.guardLeaving(async () => false)

      release()
      await navigation.back().finished
      assert.equal(navigator.route.name, 'orderList')
    })
  })
})

// Mimics the Navigation API: navigations dispatch a `navigate` event that can be intercepted or cancelled
const makeFakeNavigation = (initialUrl, {previousEntries = 0} = {}) => {
  const listeners = new Set()
  let lastKey = 0
  const entry = (url, state) => ({url, key: String(lastKey++), getState: () => state})
  const entries = [...Array(previousEntries).fill('http://localhost/elsewhere'), `http://localhost${initialUrl}`].map(entry)
  let index = entries.length - 1

  const dispatch = ({navigationType, destination, info}, commit) => {
    let handler
    let cancelled = false
    listeners.forEach((listener) => listener({
      navigationType,
      destination,
      info,
      canIntercept: true,
      cancelable: true,
      hashChange: false,
      downloadRequest: null,
      intercept: (options) => handler = options.handler,
      preventDefault: () => cancelled = true,
    }))
    if (cancelled) return {finished: Promise.reject(new DOMException('Navigation cancelled', 'AbortError'))}
    commit()
    return {finished: Promise.resolve(handler?.())}
  }
  const traverseTo = (target, {info} = {}) => dispatch(
    {navigationType: 'traverse', destination: entries[target], info},
    () => index = target,
  )

  return {
    get currentEntry() {
      return {...entries[index], index}
    },
    addEventListener: (type, listener) => listeners.add(listener),
    navigate: (url, {info, state, history = 'push'} = {}) => {
      const destination = entry(new URL(url, 'http://localhost').href, state)
      return dispatch({navigationType: history, destination, info}, () => {
        if (history === 'replace') return entries[index] = destination
        entries.splice(index + 1, Infinity, destination)
        index++
      })
    },
    back: (options) => traverseTo(index - 1, options),
    forward: (options) => traverseTo(index + 1, options),
    traverseTo: (key, options) => traverseTo(entries.findIndex((item) => item.key === key), options),
  }
}

// Lets guards answer and the navigation they held be repeated (a task later)
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
