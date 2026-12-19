import {mount} from '@vue/test-utils'
import {assert, describe, it} from 'vitest'
import VueShell from './VueShell.vue'

describe('VueShell', () => {
  it('renders badge, slot content, and optional totalCount', () => {
    const withCount = mount(VueShell, {
      props: {badge: 'Clean Architecture', totalCount: 15},
      slots: {default: '<div data-test="body">Body</div>'},
    })
    assert.include(withCount.text(), 'Clean Architecture')
    assert.include(withCount.text(), '15')
    assert.equal(withCount.find('[data-test="body"]').text(), 'Body')
    withCount.unmount()

    const withoutCount = mount(VueShell, {
      props: {badge: 'Clean Architecture'},
      slots: {default: '<span>No count</span>'},
    })
    assert.isFalse(withoutCount.find('.vue-shell__count').exists())
    assert.include(withoutCount.text(), 'No count')
    withoutCount.unmount()
  })
})
