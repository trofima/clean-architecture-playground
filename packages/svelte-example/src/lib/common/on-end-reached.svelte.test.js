import {afterEach, assert, suite, test, vi} from 'vitest'
import {onEndReached} from './on-end-reached.js'

suite('on end reached', () => {
  afterEach(() => {
    detach?.()
    content?.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('load, when the page is scrolled near its end', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
    assert.equal(loads.count, 0)

    scrollTo(document.documentElement.scrollHeight - window.innerHeight - 100)

    assert.equal(loads.count, 1)
  })

  test('load right away, when the content does not fill the page', () => {
    const {loads} = setUp({height: 100})

    assert.equal(loads.count, 1)
  })

  test('load again, when the content grows and its end is still near', () => {
    const {loads} = setUp({height: 100})

    resize(200)

    assert.equal(loads.count, 2)
  })

  test('not load again, while the page stays at its end without growing', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
    scrollToEnd()

    scrollTo(window.scrollY - 50)
    scrollToEnd()
    resize(3 * window.innerHeight)

    assert.equal(loads.count, 1)
  })

  test('load again, once the page is scrolled away from its end and back', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
    scrollToEnd()

    scrollTo(0)
    scrollToEnd()

    assert.equal(loads.count, 2)
  })

  test('not take the end as reached, while it cannot load', () => {
    const {loads} = setUp({height: 3 * window.innerHeight, canLoad: false})
    scrollToEnd()
    assert.equal(loads.count, 0)
    loads.possible = true

    scrollTo(window.scrollY - 50)

    assert.equal(loads.count, 1)
  })

  test('load again, once for each press of a key that scrolls down at the end, but not a held one', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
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

  test('load again, once for a wheel turn down at the end, until the mouse moves', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
    scrollToEnd()

    turnWheel()
    turnWheel()
    turnWheel(-100)
    moveMouse()
    turnWheel(-100)
    turnWheel()

    assert.equal(loads.count, 3)
  })

  test('load again, once for each upward swipe at the end', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
    scrollToEnd()

    swipe({up: true})
    swipe({up: false})
    swipe({up: true})

    assert.equal(loads.count, 3)
  })

  test('not load on a try to scroll further down, away from the end or while it cannot load', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})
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

  test('stop loading, once detached', () => {
    const {loads} = setUp({height: 3 * window.innerHeight})

    detach()
    scrollToEnd()

    assert.equal(loads.count, 0)
  })
})

let content
let detach

// jsdom dispatches DOM events but does not calculate layout or observe resizes.
let notifyResize
const setUp = ({height, canLoad = true}) => {
  content = document.createElement('div')
  document.body.append(content)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() =>
    Math.max(window.innerHeight, content.offsetHeight))
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback) {
      notifyResize = callback
    }
    observe() {}
    disconnect() {
      notifyResize = undefined
    }
  })
  const loads = {count: 0, possible: canLoad}
  detach = onEndReached({canLoad: () => loads.possible, load: () => loads.count++})(content)
  resize(height)
  return {loads}
}

const resize = (height) => {
  Object.defineProperty(content, 'offsetHeight', {configurable: true, value: height})
  notifyResize?.()
}

const scrollTo = (top) => {
  vi.stubGlobal('scrollY', Math.min(top, document.documentElement.scrollHeight - window.innerHeight))
  window.dispatchEvent(new Event('scroll'))
}

const scrollToEnd = () => scrollTo(document.documentElement.scrollHeight)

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
