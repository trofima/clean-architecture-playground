import {describe, expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {render} from 'vitest-browser-vue'
import VueShell from './VueShell.vue'

describe('VueShell', () => {
  it('renders brand, architecture badge, slot content, and optional totalCount', async () => {
    const screen = await render(VueShell, {
      props: {badge: 'Vue 3 Best Practices', totalCount: 42},
      slots: {default: '<main>Order Workspace Content</main>'},
    })

    await expect.element(page.getByText('Vue Studio')).toBeVisible()
    await expect.element(page.getByText('Order Workspace Content')).toBeVisible()
    expect(screen.container.textContent).toContain('Vue 3 Best Practices')
    expect(screen.container.textContent).toContain('42')

    await screen.rerender({badge: 'Custom Badge', totalCount: undefined})
    expect(screen.container.textContent).toContain('Custom Badge')
    expect(screen.container.querySelector('.vue-shell__count')).toBeNull()
  })
})
