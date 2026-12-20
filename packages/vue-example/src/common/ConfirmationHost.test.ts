import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Dialog from 'primevue/dialog'
import {assert, describe, it} from 'vitest'
import {VuePrompter} from '@/dependencies/prompter'
import ConfirmationHost from './ConfirmationHost.vue'

describe('ConfirmationHost', () => {
  it('renders dialog for pending confirmations and resolves on Confirm, Cancel, and dismiss', async () => {
    const prompter = new VuePrompter()
    const wrapper = mount(ConfirmationHost, {
      props: {prompter},
      global: {
        plugins: [PrimeVue],
        stubs: {Teleport: true},
      },
    })

    assert.isFalse(wrapper.find('[role="alertdialog"]').exists())

    const confirmPromise = prompter.confirm('Remove this order?', {type: 'danger'})
    await nextTick()

    const dialog = wrapper.find('[role="alertdialog"]')
    assert.isTrue(dialog.exists())
    assert.include(dialog.text(), 'Remove this order?')
    const confirmBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Confirm')!
    await confirmBtn.trigger('click')
    assert.isTrue(await confirmPromise)
    await nextTick()
    assert.isFalse(wrapper.find('[role="alertdialog"]').exists())

    const cancelPromise = prompter.confirm('Discard changes?', {type: 'warning'})
    await nextTick()
    const cancelBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Cancel')!
    await cancelBtn.trigger('click')
    assert.isFalse(await cancelPromise)

    const dismissPromise = prompter.confirm('Leave page?', {type: 'warning'})
    await nextTick()
    wrapper.findComponent(Dialog).vm.$emit('update:visible', true)
    assert.isDefined(prompter.pending.value)
    wrapper.findComponent(Dialog).vm.$emit('update:visible', false)
    assert.isFalse(await dismissPromise)

    wrapper.unmount()
  })
})
