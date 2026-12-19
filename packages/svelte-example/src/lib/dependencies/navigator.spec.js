import {expect, test} from '@playwright/test'

// The navigator over SvelteKit's real router, in a real browser: the app of test/navigator-app has an order list
// at / and orders at /orders/[id], each with a link to order 2, and hands its navigator to the tests

test.describe('kit navigator', () => {
  test('open an order at its url, once it is rendered', async ({page}) => {
    await openApp(page, '/')

    await call(page, 'openOrder', 'a b')

    assert(await page.locator('h1').textContent()).toBe('Order a b')
    await expect(page).toHaveURL('/orders/a%20b')
    assert(await historyIndex(page)).toBe(1)
  })

  test('go back on close to where the order was opened from', async ({page}) => {
    await openApp(page, '/')
    await call(page, 'openOrder', '1')

    await call(page, 'close')

    assert(await page.locator('h1').textContent()).toBe('Order list')
    await expect(page).toHaveURL('/')
    assert(await historyIndex(page)).toBe(0)
  })

  test('go back on close to where the order was opened from, after a reload', async ({page}) => {
    await openApp(page, '/')
    await call(page, 'openOrder', '1')
    await page.reload()
    await expect(page.locator('h1')).toHaveText('Order 1')

    await call(page, 'close')

    await expect(page).toHaveURL('/')
    assert(await historyIndex(page)).toBe(0)
  })

  test('replace an order opened directly with the list on close, without leaving the app', async ({page}) => {
    await openApp(page, '/')
    await openApp(page, '/orders/1')

    await call(page, 'close')

    await expect(page).toHaveURL('/')
    assert(await historyIndex(page)).toBe(1)
  })

  test('reject opening an order with why it failed, staying where it was', async ({page}) => {
    await openApp(page, '/')
    await failLoadingPage(page, orderPage)

    const error = await call(page, 'openOrder', '1').catch((error) => error)

    expect(error.message).toContain('Failed to fetch dynamically imported module')
    await expect(page).toHaveURL('/')
    await expect(page.locator('h1')).toHaveText('Order list')
  })

  test('reject going back to where the order was opened from with why it failed, staying where it was', async ({page}) => {
    await openApp(page, '/')
    await call(page, 'openOrder', '1')
    // Reloaded, the app has yet to load the list's code
    await page.reload()
    await expect(page.locator('h1')).toHaveText('Order 1')
    await failLoadingPage(page, orderListPage)

    const error = await call(page, 'close').catch((error) => error)

    expect(error.message).toContain('Failed to fetch dynamically imported module')
    await expect(page).toHaveURL('/orders/1')
    assert(await historyIndex(page)).toBe(1)
  })

  test('reject replacing an order opened directly with the list with why it failed, staying where it was', async ({page}) => {
    await openApp(page, '/orders/1')
    await failLoadingPage(page, orderListPage)

    const error = await call(page, 'close').catch((error) => error)

    expect(error.message).toContain('Failed to fetch dynamically imported module')
    await expect(page).toHaveURL('/orders/1')
    await expect(page.locator('h1')).toHaveText('Order 1')
  })

  test.describe('leaving guards', () => {
    test('hold a back navigation until they agree, then repeat it', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page)

      await page.evaluate(() => history.back())
      await expect.poll(() => askedCount(page)).toBe(1)
      await expect(page).toHaveURL('/orders/1')

      await answer(page, true)
      await expect(page).toHaveURL('/')
      assert(await historyIndex(page)).toBe(0)
    })

    test('repeat a back navigation they agree to at once', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page, {answer: true})

      await page.evaluate(() => history.back())

      await expect(page).toHaveURL('/')
      await expect(page.locator('h1')).toHaveText('Order list')
      assert(await historyIndex(page)).toBe(0)
    })

    test('cancel a navigation they refuse', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page, {answer: false})

      await page.evaluate(() => history.back())

      await expect.poll(() => askedCount(page)).toBe(1)
      await expect.poll(() => historyIndex(page)).toBe(1)
      await expect(page).toHaveURL('/orders/1')
      await expect(page.locator('h1')).toHaveText('Order 1')
    })

    test('repeat a link navigation to its url', async ({page}) => {
      await openApp(page, '/orders/1')
      await guard(page, {answer: true})

      await page.getByRole('link', {name: 'Order 2'}).click()

      await expect(page).toHaveURL('/orders/2')
      await expect(page.locator('h1')).toHaveText('Order 2')
      assert(await historyIndex(page)).toBe(1)
    })

    test('ask once for navigations while deciding, going on with the first', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page)
      await page.evaluate(() => history.back())
      await expect.poll(() => askedCount(page)).toBe(1)

      await page.getByRole('link', {name: 'Order 2'}).click()
      await answer(page, true)

      await expect(page).toHaveURL('/')
      assert(await askedCount(page)).toBe(1)
    })

    test('let navigations of core through, as core has decided on them', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page, {answer: false})

      await call(page, 'close')
      await call(page, 'openOrder', '2')

      await expect(page).toHaveURL('/orders/2')
      assert(await askedCount(page)).toBe(0)
    })

    test('stop guarding once released', async ({page}) => {
      await openApp(page, '/')
      await call(page, 'openOrder', '1')
      await guard(page, {answer: false})

      await page.evaluate(() => window.releaseGuard())
      await page.evaluate(() => history.back())

      await expect(page).toHaveURL('/')
      assert(await askedCount(page)).toBe(0)
    })

    test('let the app be left', async ({page}) => {
      await openApp(page, '/orders/1')
      await guard(page, {answer: false})
      const dialogs = []
      page.on('dialog', (dialog) => dialogs.push(dialog.type()) && dialog.dismiss())

      await page.reload()

      await expect(page.locator('h1')).toHaveText('Order 1')
      assert(dialogs).toEqual([])
    })
  })
})

// A plain assertion, for what is already settled when it is checked
const assert = (value) => expect(value)

// Loads the app at the url, as typing it does: in a new entry, the first one at index 0
const openApp = async (page, url) => {
  await page.goto(url)
  await page.waitForFunction(() => window.kitNavigator)
}

// The code of the fixture's pages, as Vite's dev server serves it
const orderListPage = /\/src\/routes\/\+page\.svelte/
const orderPage = /\/src\/routes\/orders\//

const failLoadingPage = (page, pageCode) => page.route(pageCode, (route) => route.abort())

const call = (page, method, ...args) =>
  page.evaluate(([method, args]) => window.kitNavigator[method](...args), [method, args])

const historyIndex = (page) => page.evaluate(() => window.navigation.currentEntry.index)

// Guards leaving the page: it answers at once when given an answer, otherwise when the test answers
const guard = (page, {answer} = {}) => page.evaluate((answer) => {
  window.answers = []
  window.releaseGuard = window.kitNavigator.guardLeaving(() => new Promise((resolve) => {
    window.answers.push(resolve)
    if (answer !== undefined) resolve(answer)
  }))
}, answer)

const answer = (page, confirmed) => page.evaluate((confirmed) => window.answers.at(-1)(confirmed), confirmed)

const askedCount = (page) => page.evaluate(() => window.answers.length)
