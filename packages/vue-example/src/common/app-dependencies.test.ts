import {defineComponent, h} from 'vue'
import {mount} from '@vue/test-utils'
import {assert, describe, it, vi} from 'vitest'
import {
  APP_DEPENDENCIES,
  useAppDependencies,
  type AppDependencies,
  type OrderManagementInstance,
} from './app-dependencies'
import {VuePrompter} from '@/dependencies/prompter'

describe('useAppDependencies', () => {
  let received: AppDependencies | undefined
  const Consumer = defineComponent({
    setup() {
      received = useAppDependencies()
      return () => h('div')
    },
  })

  it('returns injected dependencies when provided', () => {
    received = undefined
    const dependencies: AppDependencies = {
      orderManagement: {} as OrderManagementInstance,
      prompter: new VuePrompter(),
    }

    const wrapper = mount(Consumer, {
      global: {provide: {[APP_DEPENDENCIES as symbol]: dependencies}},
    })
    assert.strictEqual(received, dependencies)
    wrapper.unmount()
  })

  it('throws when APP_DEPENDENCIES is not provided', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    assert.throws(() => mount(Consumer), 'APP_DEPENDENCIES is not provided')
    warnSpy.mockRestore()
  })
})
