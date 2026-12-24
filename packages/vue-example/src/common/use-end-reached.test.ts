// @vitest-environment jsdom
import {defineComponent, h, KeepAlive, nextTick, ref} from 'vue'
import {enableAutoUnmount, mount} from '@vue/test-utils'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {useEndReached} from './use-end-reached'

// jsdom lays nothing out: the page's measures are made up, the window is 800px tall
const windowHeight = 800
const threshold = 50
const page = {contentHeight: 3000}
const loads = {count: 0, possible: true}

const Content = defineComponent({
  setup() {
    const element = ref<HTMLElement | null>(null)
    useEndReached(element, {canLoad: () => loads.possible, load: () => loads.count++, threshold})
    return () => h('div', {ref: element})
  },
})

const scrollTo = (scrollY: number) => {
  vi.stubGlobal('scrollY', scrollY)
  window.dispatchEvent(new Event('scroll'))
}

// Scrolls to `before` pixels short of the end of the page, which is never shorter than the window
const scrollToEnd = ({before = 0} = {}) => scrollTo(Math.max(page.contentHeight, window.innerHeight) - window.innerHeight - before)

const resizeWindow = (height: number) => {
  vi.stubGlobal('innerHeight', height)
  window.dispatchEvent(new Event('resize'))
}

const resizeContent = (height: number) => {
  page.contentHeight = height
  vi.mocked(ResizeObserver).mock.calls[0]![0]([], {} as ResizeObserver)
}

enableAutoUnmount(afterEach)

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

describe('useEndReached', () => {
  beforeEach(() => {
    page.contentHeight = 3000
    loads.count = 0
    loads.possible = true
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => page.contentHeight)
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => Math.max(page.contentHeight, window.innerHeight))
    vi.stubGlobal('innerHeight', windowHeight)
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('ResizeObserver', vi.fn(function () {
      return {observe: vi.fn(), disconnect: vi.fn()}
    }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('pauses loading while cached and resumes when activated', async () => {
    const visible = ref(true)
    mount(() => h(KeepAlive, () => visible.value ? h(Content) : null))

    visible.value = false
    await nextTick()
    scrollToEnd()
    expect(loads.count).toBe(0)

    visible.value = true
    await nextTick()
    scrollToEnd()
    expect(loads.count).toBe(1)
  })

  it('loads, when the page is scrolled near its end', () => {
    mount(Content)
    scrollToEnd({before: threshold + 1})
    expect(loads.count).toBe(0)

    scrollToEnd({before: threshold})

    expect(loads.count).toBe(1)
  })

  it('loads, when the content does not fill the window', () => {
    mount(Content)

    resizeContent(300)

    expect(loads.count).toBe(1)
  })

  it('loads, when the window grows to show the end', () => {
    mount(Content)
    resizeWindow(page.contentHeight - threshold - 1)
    expect(loads.count).toBe(0)

    resizeWindow(page.contentHeight - threshold)

    expect(loads.count).toBe(1)
  })

  it('loads again, when the content grows and its end is still near', () => {
    mount(Content)
    resizeContent(300)

    resizeContent(600)

    expect(loads.count).toBe(2)
  })

  it('does not load again, while the page stays at its end without growing', () => {
    mount(Content)
    scrollToEnd()

    scrollToEnd({before: threshold - 10})
    resizeContent(3000)

    expect(loads.count).toBe(1)
  })

  it('loads again, once the page is scrolled away from its end and back', () => {
    mount(Content)
    scrollToEnd()

    scrollToEnd({before: threshold + 1})
    scrollToEnd()

    expect(loads.count).toBe(2)
  })

  it('does not take the end as reached, while it cannot load', () => {
    mount(Content)
    loads.possible = false
    scrollToEnd()
    expect(loads.count).toBe(0)
    loads.possible = true

    scrollToEnd({before: threshold - 10})

    expect(loads.count).toBe(1)
  })

  it('loads again, once for each press of a key that scrolls down at the end, but not a held one', () => {
    mount(Content)
    scrollToEnd()

    press('ArrowDown')
    press('PageDown')
    press('End')
    press(' ')
    press('ArrowDown', {repeat: true})
    press('ArrowUp')
    press('a')

    expect(loads.count).toBe(5)
  })

  it('loads again, once for a wheel turn down at the end, until the mouse moves', () => {
    mount(Content)
    scrollToEnd()

    turnWheel()
    turnWheel()
    turnWheel(-100)
    moveMouse()
    turnWheel(-100)
    turnWheel()

    expect(loads.count).toBe(3)
  })

  it('loads again, once for each upward swipe at the end', () => {
    mount(Content)
    scrollToEnd()

    swipe({up: true})
    swipe({up: false})
    swipe({up: true})

    expect(loads.count).toBe(3)
  })

  it('does not load on a try to scroll further down, away from the end or while it cannot load', () => {
    mount(Content)
    press('End')
    scrollToEnd()
    scrollTo(0)
    scrollToEnd()
    loads.possible = false

    press('End')
    turnWheel()
    swipe({up: true})

    expect(loads.count).toBe(2)
  })

  it('stops loading, once unmounted', () => {
    const wrapper = mount(Content)

    wrapper.unmount()
    scrollToEnd()

    expect(loads.count).toBe(0)
    expect(vi.mocked(ResizeObserver).mock.results[0]!.value.disconnect.mock.calls.length).toBe(1)
  })
})
