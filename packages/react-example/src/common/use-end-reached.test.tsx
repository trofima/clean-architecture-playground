import {useRef} from 'react'
import {cleanup, render} from '@testing-library/react'
import {afterEach, assert, beforeEach, describe, it, vi} from 'vitest'
import {useEndReached} from './use-end-reached'

// jsdom lays nothing out: the page's measures are made up, the window is 800px tall
const windowHeight = 800
const threshold = 50
const page = {contentHeight: 3000}
const loads = {count: 0, possible: true}

const Content = () => {
  const ref = useRef<HTMLDivElement>(null)
  useEndReached(ref, {canLoad: () => loads.possible, load: () => loads.count++, threshold})
  return <div ref={ref} />
}

const scrollTo = (scrollY: number) => {
  vi.stubGlobal('scrollY', scrollY)
  window.dispatchEvent(new Event('scroll'))
}

// Scrolls to `before` pixels short of the end of the page, which is never shorter than the window
const scrollToEnd = ({before = 0} = {}) => scrollTo(Math.max(page.contentHeight, windowHeight) - windowHeight - before)

const resizeContent = (height: number) => {
  page.contentHeight = height
  vi.mocked(ResizeObserver).mock.calls[0]![0]([], {} as ResizeObserver)
}

describe('useEndReached', () => {
  beforeEach(() => {
    page.contentHeight = 3000
    loads.count = 0
    loads.possible = true
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => page.contentHeight)
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => Math.max(page.contentHeight, windowHeight))
    vi.stubGlobal('innerHeight', windowHeight)
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('ResizeObserver', vi.fn(function () {
      return {observe: vi.fn(), disconnect: vi.fn()}
    }))
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('loads, when the page is scrolled near its end', () => {
    render(<Content />)
    scrollToEnd({before: threshold + 1})
    assert.equal(loads.count, 0)

    scrollToEnd({before: threshold})

    assert.equal(loads.count, 1)
  })

  it('loads, when the content does not fill the window', () => {
    render(<Content />)

    resizeContent(300)

    assert.equal(loads.count, 1)
  })

  it('loads again, when the content grows and its end is still near', () => {
    render(<Content />)
    resizeContent(300)

    resizeContent(600)

    assert.equal(loads.count, 2)
  })

  it('does not load again, while the page stays at its end without growing', () => {
    render(<Content />)
    scrollToEnd()

    scrollToEnd({before: threshold - 10})
    resizeContent(3000)

    assert.equal(loads.count, 1)
  })

  it('loads again, once the page is scrolled away from its end and back', () => {
    render(<Content />)
    scrollToEnd()

    scrollToEnd({before: threshold + 1})
    scrollToEnd()

    assert.equal(loads.count, 2)
  })

  it('does not take the end as reached, while it cannot load', () => {
    render(<Content />)
    loads.possible = false
    scrollToEnd()
    assert.equal(loads.count, 0)
    loads.possible = true

    scrollToEnd({before: threshold - 10})

    assert.equal(loads.count, 1)
  })

  it('stops loading, once unmounted', () => {
    const {unmount} = render(<Content />)

    unmount()
    scrollToEnd()

    assert.equal(loads.count, 0)
    assert.equal(vi.mocked(ResizeObserver).mock.results[0]!.value.disconnect.mock.calls.length, 1)
  })
})
