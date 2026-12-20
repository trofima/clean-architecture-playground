import {afterEach, describe, expect, it} from 'vitest'
import {onEndReached} from './on-end-reached.ts'

describe('on end reached', () => {
  afterEach(() => {
    detach?.()
    content?.remove()
    window.scrollTo(0, 0)
  })

  it('loads, when the page is scrolled near its end', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    expect(loads.count).toBe(0)

    await scrollTo(document.documentElement.scrollHeight - window.innerHeight - 100)

    expect(loads.count).toBe(1)
  })

  it('loads right away, when the content does not fill the page', async () => {
    const {loads} = await setUp({height: 100})

    expect(loads.count).toBe(1)
  })

  it('loads again, when the content grows and its end is still near', async () => {
    const {loads} = await setUp({height: 100})

    await resize(200)

    expect(loads.count).toBe(2)
  })

  it('does not load again, while the page stays at its end without growing', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollTo(window.scrollY - 50)
    await scrollToEnd()
    await resize(3 * window.innerHeight)

    expect(loads.count).toBe(1)
  })

  it('loads again, once the page is scrolled away from its end and back', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollTo(0)
    await scrollToEnd()

    expect(loads.count).toBe(2)
  })

  it('does not take the end as reached, while it cannot load', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight, canLoad: false})
    await scrollToEnd()
    expect(loads.count).toBe(0)
    loads.possible = true

    await scrollTo(window.scrollY - 50)

    expect(loads.count).toBe(1)
  })

  it('loads again, once for each press of a key that scrolls down at the end, but not a held one', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    press('ArrowDown')
    press('PageDown')
    press('End')
    press(' ')
    press('ArrowDown', {repeat: true})
    press('ArrowUp')
    press('a')

    expect(loads.count).toBe(5)
  })

  it('loads again, once for a wheel turn down at the end, until the mouse moves', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    turnWheel()
    turnWheel()
    turnWheel(-100)
    moveMouse()
    turnWheel(-100)
    turnWheel()

    expect(loads.count).toBe(3)
  })

  it('loads again, once for each upward swipe at the end', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    swipe({up: true})
    swipe({up: false})
    swipe({up: true})

    expect(loads.count).toBe(3)
  })

  it('does not load on a try to scroll further down, away from the end or while it cannot load', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})
    press('End')
    await scrollToEnd()
    await scrollTo(0)
    await scrollToEnd()
    loads.possible = false

    press('End')
    turnWheel()
    swipe({up: true})

    expect(loads.count).toBe(2)
  })

  it('stops loading, once detached', async () => {
    const {loads} = await setUp({height: 3 * window.innerHeight})

    detach?.()
    await scrollToEnd()

    expect(loads.count).toBe(0)
  })
})

let content: HTMLElement | undefined
let detach: (() => void) | undefined

const setUp = async ({height, canLoad = true}: {height: number, canLoad?: boolean}) => {
  content = document.createElement('div')
  content.style.height = `${height}px`
  document.body.append(content)
  const loads = {count: 0, possible: canLoad}
  detach = onEndReached({canLoad: () => loads.possible, load: () => loads.count++})(content) ?? undefined
  await nextFrames()
  return {loads}
}

const resize = async (height: number) => {
  content!.style.height = `${height}px`
  await nextFrames()
}

const scrollTo = async (top: number) => {
  window.scrollTo(0, top)
  await nextFrames()
}

const scrollToEnd = () => scrollTo(document.documentElement.scrollHeight)

// Scroll events and resize observations are delivered by the next frames
const nextFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

const press = (key: string, {repeat = false} = {}) => window.dispatchEvent(new KeyboardEvent('keydown', {key, repeat}))

const turnWheel = (deltaY = 100) => window.dispatchEvent(new WheelEvent('wheel', {deltaY}))

const moveMouse = () => window.dispatchEvent(new Event('pointermove'))

const touch = (type: string, clientY: number) => {
  const event = new Event(type)
  Object.defineProperty(event, 'touches', {value: [{clientY}]})
  window.dispatchEvent(event)
}

const swipe = ({up}: {up: boolean}) => {
  const step = up ? -50 : 50
  touch('touchstart', 500)
  touch('touchmove', 500 + step)
  touch('touchmove', 500 + 2 * step)
}
