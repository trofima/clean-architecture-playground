import {defineComponent, h, useTemplateRef} from 'vue'
import {afterEach, describe, expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import {useEndReached} from './use-end-reached'

const threshold = 50
const loads = {count: 0, possible: true}

const Content = defineComponent({
  props: {height: {type: Number, required: true}},
  setup(props) {
    const content = useTemplateRef<HTMLElement>('content')
    useEndReached(content, {canLoad: () => loads.possible, load: () => loads.count++, threshold})
    return () => h('div', {ref: 'content', style: {height: `${props.height}px`}})
  },
})

describe('useEndReached', () => {
  const viewport = {width: window.innerWidth, height: window.innerHeight}
  let screen: Awaited<ReturnType<typeof render>> | undefined

  afterEach(async () => {
    screen?.unmount()
    window.scrollTo(0, 0)
    await page.viewport(viewport.width, viewport.height)
  })

  const setUp = async ({height, canLoad = true}: {height: number, canLoad?: boolean}) => {
    loads.count = 0
    loads.possible = canLoad
    screen = await render(Content, {props: {height}})
    await nextFrames()
  }

  const resize = async (height: number) => {
    await screen!.rerender({height})
    await nextFrames()
  }

  it('loads, when the page is scrolled near its end', async () => {
    await setUp({height: 3 * window.innerHeight})
    await scrollToEnd({before: threshold + 1})
    expect(loads.count).toBe(0)

    await scrollToEnd({before: threshold})

    expect(loads.count).toBe(1)
  })

  it('loads right away, when the content does not fill the window', async () => {
    await setUp({height: 100})

    expect(loads.count).toBe(1)
  })

  it('loads again, when the content grows and its end is still near', async () => {
    await setUp({height: 100})

    await resize(200)

    expect(loads.count).toBe(2)
  })

  it('loads, when the window grows to show the end', async () => {
    await setUp({height: window.innerHeight + 2 * threshold})
    expect(loads.count).toBe(0)

    await page.viewport(viewport.width, viewport.height + 2 * threshold)
    await nextFrames()

    expect(loads.count).toBe(1)
  })

  it('does not load again, while the page stays at its end without growing', async () => {
    await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollToEnd({before: threshold - 10})
    await scrollToEnd()
    await resize(3 * window.innerHeight)

    expect(loads.count).toBe(1)
  })

  it('loads again, once the page is scrolled away from its end and back', async () => {
    await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    await scrollToEnd({before: threshold + 1})
    await scrollToEnd()

    expect(loads.count).toBe(2)
  })

  it('does not take the end as reached, while it cannot load', async () => {
    await setUp({height: 3 * window.innerHeight, canLoad: false})
    await scrollToEnd()
    expect(loads.count).toBe(0)
    loads.possible = true

    await scrollToEnd({before: threshold - 10})

    expect(loads.count).toBe(1)
  })

  it('loads again, once for each press of a key that scrolls down at the end, but not a held one', async () => {
    await setUp({height: 3 * window.innerHeight})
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
    await setUp({height: 3 * window.innerHeight})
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
    await setUp({height: 3 * window.innerHeight})
    await scrollToEnd()

    swipe({up: true})
    swipe({up: false})
    swipe({up: true})

    expect(loads.count).toBe(3)
  })

  it('does not load on a try to scroll further down, away from the end or while it cannot load', async () => {
    await setUp({height: 3 * window.innerHeight})
    press('End')
    await scrollToEnd()
    await scrollToEnd({before: threshold + 1})
    await scrollToEnd()
    loads.possible = false

    press('End')
    turnWheel()
    swipe({up: true})

    expect(loads.count).toBe(2)
  })

  it('stops loading, once unmounted', async () => {
    await setUp({height: 3 * window.innerHeight})

    screen!.unmount()
    screen = undefined
    await scrollToEnd()
    press('End')

    expect(loads.count).toBe(0)
  })
})

// Scrolls to `before` pixels short of the end of the page
const scrollToEnd = async ({before = 0} = {}) => {
  window.scrollTo(0, document.documentElement.scrollHeight - window.innerHeight - before)
  await nextFrames()
}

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

// Scroll events and resize observations are delivered by the next frames
const nextFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
