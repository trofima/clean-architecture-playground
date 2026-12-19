import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Dialog from 'primevue/dialog'
import {assert, describe, it, vi} from 'vitest'
import {VueNotifier} from '@/dependencies/notifier'
import ConfirmationHost from './ConfirmationHost.vue'

describe('ConfirmationHost', () => {
  it('renders dialog for pending confirmations and resolves on Confirm, Cancel, and dismiss', async () => {
    const notifier = new VueNotifier(vi.fn())
    const wrapper = mount(ConfirmationHost, {
      props: {notifier},
      global: {
        plugins: [PrimeVue],
        stubs: {Teleport: true},
      },
    })

    assert.isFalse(wrapper.find('[role="alertdialog"]').exists())

    const confirmPromise = notifier.confirm('Remove this order?', {type: 'danger'})
    await nextTick()

    const dialog = wrapper.find('[role="alertdialog"]')
    assert.isTrue(dialog.exists())
    assert.include(dialog.text(), 'Remove this order?')
    const confirmBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Confirm')!
    await confirmBtn.trigger('click')
    assert.isTrue(await confirmPromise)
    await nextTick()
    assert.isFalse(wrapper.find('[role="alertdialog"]').exists())

    const cancelPromise = notifier.confirm('Discard changes?', {type: 'warning'})
    await nextTick()
    const cancelBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Cancel')!
    await cancelBtn.trigger('click')
    assert.isFalse(await cancelPromise)

    const dismissPromise = notifier.confirm('Leave page?', {type: 'warning'})
    await nextTick()
    wrapper.findComponent(Dialog).vm.$emit('update:visible', true)
    assert.isDefined(notifier.pending.value)
    wrapper.findComponent(Dialog).vm.$emit('update:visible', false)
    assert.isFalse(await dismissPromise)

    wrapper.unmount()
  })
})
