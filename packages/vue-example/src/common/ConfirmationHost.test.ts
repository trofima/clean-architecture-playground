// @vitest-environment jsdom
import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Dialog from 'primevue/dialog'
import {describe, expect, it} from 'vitest'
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

    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)

    const confirmPromise = prompter.confirm('Remove this order?', {type: 'danger'})
    await nextTick()

    const dialog = wrapper.find('[role="alertdialog"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('Remove this order?')
    const confirmBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Confirm')!
    await confirmBtn.trigger('click')
    expect(await confirmPromise).toBe(true)
    await nextTick()
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)

    const cancelPromise = prompter.confirm('Discard changes?', {type: 'warning'})
    await nextTick()
    const cancelBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Cancel')!
    await cancelBtn.trigger('click')
    expect(await cancelPromise).toBe(false)

    const dismissPromise = prompter.confirm('Leave page?', {type: 'warning'})
    await nextTick()
    wrapper.findComponent(Dialog).vm.$emit('update:visible', true)
    expect(prompter.pending.value).toBeDefined()
    wrapper.findComponent(Dialog).vm.$emit('update:visible', false)
    expect(await dismissPromise).toBe(false)

    wrapper.unmount()
  })
})
