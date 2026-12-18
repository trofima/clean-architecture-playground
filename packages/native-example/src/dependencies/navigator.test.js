import {assert} from 'chai'
import {AppNavigator, matchRoute} from './navigator.js'

suite('AppNavigator', () => {
  test('match routes with their params', () => {
    assert.deepEqual(matchRoute('http://localhost/order/1'), {name: 'order', params: {id: '1'}})
    assert.deepEqual(matchRoute('http://localhost/order/a%20b'), {name: 'order', params: {id: 'a b'}})
    assert.deepEqual(matchRoute('http://localhost/'), {name: 'orderList', params: {}})
    assert.deepEqual(matchRoute('http://localhost/order'), {name: 'orderList', params: {}}, 'unknown urls fall back to the list')
    assert.deepEqual(matchRoute('http://localhost/unknown'), {name: 'orderList', params: {}}, 'unknown urls fall back to the list')
  })

  test('emit current route on subscribe and routes of further navigations', async () => {
    const navigator = new AppNavigator(makeFakeNavigation('/'))
    const routes = []
    navigator.subscribe(({name, params}) => routes.push({name, params}))

    await navigator.openOrder('a b')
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

  test('go back on close when the previous entry belongs to the app', async () => {
    const navigation = makeFakeNavigation('/')
    const navigator = new AppNavigator(navigation)

    await navigator.openOrder('1')
    await navigator.close()
    assert.equal(navigator.route.name, 'orderList')
    assert.equal(navigation.currentEntry.index, 0)
  })

  test('open the list on close when opened directly, without leaving the app', async () => {
    const navigation = makeFakeNavigation('/order/1', {previousEntries: 1})
    const navigator = new AppNavigator(navigation)

    await navigator.close()
    assert.equal(navigator.route.name, 'orderList')
    assert.equal(navigation.currentEntry.url, 'http://localhost/')
    assert.equal(navigation.currentEntry.index, 2)
  })
})

// Mimics the Navigation API: navigate/back dispatch an interceptable `navigate` event
const makeFakeNavigation = (initialUrl, {previousEntries = 0} = {}) => {
  const listeners = new Set()
  const entries = [...Array(previousEntries).fill('http://localhost/elsewhere'), `http://localhost${initialUrl}`]
  let index = entries.length - 1

  const dispatch = (url, commit) => {
    let handler
    listeners.forEach((listener) => listener({
      canIntercept: true,
      hashChange: false,
      downloadRequest: null,
      destination: {url},
      intercept: (options) => handler = options.handler,
    }))
    commit()
    return {finished: Promise.resolve(handler?.())}
  }

  return {
    get currentEntry() {
      return {url: entries[index], index}
    },
    addEventListener: (type, listener) => listeners.add(listener),
    navigate: (url) => dispatch(`http://localhost${url}`, () => {
      entries.splice(index + 1, Infinity, `http://localhost${url}`)
      index++
    }),
    back: () => dispatch(entries[index - 1], () => index--),
  }
}
