import {afterEach, assert, suite, test} from 'vitest'
import {onEndReached} from './on-end-reached.js'

suite('on end reached', () => {
  afterEach(() => {
    detach?.()
    content?.remove()
    window.scrollTo(0, 0)
  })

  test('load, when the page is scrolled near its end', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    assert.equal(loads.count, 0)

    await scrollTo(document.documentElement.scrollHeight - window.innerHeight - 100)

    assert.equal(loads.count, 1)
  })

  test('load right away, when the content does not fill the page', async () => {
    const {loads} = await setUp({height: 100})

    assert.equal(loads.count, 1)
  })

  test('load again, when the content grows and its end is still near', async () => {
    const {loads} = await setUp({height: 100})

    await resize(200)

    assert.equal(loads.count, 2)
  })

  test('not load again, while the page stays at its end without growing', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollTo(window.scrollY - 50)
    await scrollToEnd()
    await resize(3 * window.innerHeight)

    assert.equal(loads.count, 1)
  })

  test('load again, once the page is scrolled away from its end and back', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollTo(0)
    await scrollToEnd()

    assert.equal(loads.count, 2)
  })

  test('not take the end as reached, while it cannot load', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight, canLoad: false})
    await scrollToEnd()
    assert.equal(loads.count, 0)
    loads.possible = true

    await scrollTo(window.scrollY - 50)

    assert.equal(loads.count, 1)
  })

  test('stop loading, once detached', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})

    detach()
    await scrollToEnd()

    assert.equal(loads.count, 0)
  })
})

let content
let detach

const setUp = async ({height, canLoad = true}) => {
  content = document.createElement('div')
  content.style.height = `${height}px`
  document.body.append(content)
  const loads = {count: 0, possible: canLoad}
  detach = onEndReached({canLoad: () => loads.possible, load: () => loads.count++})(content)
  await nextFrames()
  return {loads}
}

const resize = async (height) => {
  content.style.height = `${height}px`
  await nextFrames()
}

const scrollTo = async (top) => {
  window.scrollTo(0, top)
  await nextFrames()
}

const scrollToEnd = () => scrollTo(document.documentElement.scrollHeight)

// Scroll events and resize observations are delivered by the next frames
const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
