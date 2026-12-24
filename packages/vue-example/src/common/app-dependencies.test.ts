// @vitest-environment jsdom
import {defineComponent, h} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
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
    expect(received).toBe(dependencies)
    wrapper.unmount()
  })

  it('throws when APP_DEPENDENCIES is not provided', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(() => mount(Consumer)).toThrow('APP_DEPENDENCIES is not provided')
    warnSpy.mockRestore()
  })
})
