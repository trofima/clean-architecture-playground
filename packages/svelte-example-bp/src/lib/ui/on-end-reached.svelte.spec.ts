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
