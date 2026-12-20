import {assert} from 'chai'
import {onEndReached} from './on-end-reached.js'

// happy-dom lays nothing out: the page's measures are made up, the window is 800px tall
const press = (key, {repeat = false} = {}) => window.dispatchEvent(new KeyboardEvent('keydown', {key, repeat}))

const turnWheel = (deltaY = 100) => window.dispatchEvent(new WheelEvent('wheel', {deltaY}))

const moveMouse = () => window.dispatchEvent(new Event('pointermove'))

const touch = (type, clientY) => {
  const event = new Event(type)
  Object.defineProperty(event, 'touches', {value: [{clientY}]})
  window.dispatchEvent(event)
}

const swipe = ({up}) => {
  const step = up ? -50 : 50
  touch('touchstart', 500)
  touch('touchmove', 500 + step)
  touch('touchmove', 500 + 2 * step)
}

suite('onEndReached', () => {
  const windowHeight = 800
  const threshold = 50
  const page = {contentHeight: 3000}
  const OriginalResizeObserver = globalThis.ResizeObserver
  let reportResize
  let disconnected
  let node
  let loads
  let stop

  const scrollTo = (scrollY) => {
    window.scrollTo(0, scrollY)
    window.dispatchEvent(new Event('scroll'))
  }
  // Scrolls to `before` pixels short of the end of the page, which is never shorter than the window
  const scrollToEnd = ({before = 0} = {}) => scrollTo(Math.max(page.contentHeight, window.innerHeight) - window.innerHeight - before)

  const resizeWindow = (height) => {
    window.innerHeight = height
    window.dispatchEvent(new Event('resize'))
  }

  const resize = (contentHeight) => {
    page.contentHeight = contentHeight
    reportResize([])
  }

  setup(() => {
    page.contentHeight = 3000
    disconnected = false
    globalThis.ResizeObserver = class {
      constructor(callback) { reportResize = callback }
      observe() {}
      disconnect() { disconnected = true }
    }
    window.innerHeight = windowHeight
    window.scrollTo(0, 0)
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true, get: () => Math.max(page.contentHeight, window.innerHeight),
    })
    node = document.createElement('div')
    Object.defineProperty(node, 'offsetHeight', {get: () => page.contentHeight})
    loads = {count: 0, possible: true}
    stop = onEndReached(node, {canLoad: () => loads.possible, load: () => loads.count++, threshold})
  })

  teardown(() => {
    stop()
    delete document.documentElement.scrollHeight
    globalThis.ResizeObserver = OriginalResizeObserver
  })

  test('loads, when the page is scrolled near its end', () => {
    scrollToEnd({before: threshold + 1})
    assert.equal(loads.count, 0)

    scrollToEnd({before: threshold})

    assert.equal(loads.count, 1)
  })

  test('loads, when the content does not fill the window', () => {
    resize(300)

    assert.equal(loads.count, 1)
  })

  test('loads, when the window grows to show the end', () => {
    resizeWindow(page.contentHeight - threshold - 1)
    assert.equal(loads.count, 0)

    resizeWindow(page.contentHeight - threshold)

    assert.equal(loads.count, 1)
  })

  test('loads again, when the content grows and its end is still near', () => {
    resize(300)

    resize(600)

    assert.equal(loads.count, 2)
  })

  test('does not load again, while the page stays at its end without growing', () => {
    scrollToEnd()

    scrollToEnd({before: threshold - 10})
    resize(3000)

    assert.equal(loads.count, 1)
  })

  test('loads again, once the page is scrolled away from its end and back', () => {
    scrollToEnd()

    scrollToEnd({before: threshold + 1})
    scrollToEnd()

    assert.equal(loads.count, 2)
  })

  test('does not take the end as reached, while it cannot load', () => {
    loads.possible = false
    scrollToEnd()
    assert.equal(loads.count, 0)
    loads.possible = true

    scrollToEnd({before: threshold - 10})

    assert.equal(loads.count, 1)
  })

  test('does not load while the content is hidden', () => {
    resize(0)

    assert.equal(loads.count, 0)
  })

  test('loads again, once for each press of a key that scrolls down at the end, but not a held one', () => {
    scrollToEnd()

    press('ArrowDown')
    press('PageDown')
    press('End')
    press(' ')
    press('ArrowDown', {repeat: true})
    press('ArrowUp')
    press('a')

    assert.equal(loads.count, 5)
  })

  test('loads again, once for a wheel turn down at the end, until the mouse moves', () => {
    scrollToEnd()

    turnWheel()
    turnWheel()
    turnWheel(-100)
    moveMouse()
    turnWheel(-100)
    turnWheel()

    assert.equal(loads.count, 3)
  })

  test('loads again, once for each upward swipe at the end', () => {
    scrollToEnd()

    swipe({up: true})
    swipe({up: false})
    swipe({up: true})

    assert.equal(loads.count, 3)
  })

  test('does not load on a try to scroll further down, away from the end or while it cannot load', () => {
    press('End')
    scrollToEnd()
    scrollTo(0)
    scrollToEnd()
    loads.possible = false

    press('End')
    turnWheel()
    swipe({up: true})

    assert.equal(loads.count, 2)
  })

  test('stops loading, once stopped', () => {
    stop()

    scrollToEnd()

    assert.equal(loads.count, 0)
    assert.isTrue(disconnected)
  })
})
