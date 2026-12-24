// @vitest-environment jsdom
import type {PresentationContainer} from '@clean-architecture-playground/core'
import {defineComponent, effectScope, h, KeepAlive, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useIntegration} from './integration'

const setup = () => {
  const scope = effectScope()
  const unsubscribe = vi.fn()
  const subscribe = vi.fn<PresentationContainer<number>['subscribe']>().mockReturnValue(unsubscribe)
  const presentation = {get: vi.fn().mockReturnValue(1), subscribe, unsubscribe: vi.fn()}
  const controller = {initialize: vi.fn()}
  return {scope, presentation, controller, unsubscribe}
}

describe('useIntegration', () => {
  it('passes arguments to the factory and initializes the controller', () => {
    const {scope, presentation, controller} = setup()
    const makeIntegration = vi.fn((_id: string) => ({presentation, controller}))

    scope.run(() => useIntegration(makeIntegration, 'order-1'))

    expect(makeIntegration).toHaveBeenCalledWith('order-1')
    expect(controller.initialize).toHaveBeenCalledOnce()
    scope.stop()
  })

  it('presents the initial value and subsequent updates', () => {
    const {scope, presentation, controller} = setup()
    const present = (value: number) => ({label: `Count: ${value}`})
    const {viewModel} = scope.run(() => useIntegration(() => ({presentation, controller, present})))!

    expect(viewModel.value).toEqual({label: 'Count: 1'})
    const [onChange] = presentation.subscribe.mock.calls[0]!
    onChange(2, 1)
    expect(viewModel.value).toEqual({label: 'Count: 2'})
    scope.stop()
  })

  it('keeps a cached list subscribed without reinitializing it on return', async () => {
    const {presentation, controller, unsubscribe} = setup()
    const dispose = vi.fn()
    const visible = ref(true)
    const List = defineComponent({
      setup() {
        const {viewModel} = useIntegration(() => ({presentation, controller, dispose}))
        return () => h('span', String(viewModel.value))
      },
    })
    const wrapper = mount(() => h(KeepAlive, () => visible.value ? h(List) : null))
    visible.value = false
    await nextTick()
    expect(unsubscribe).not.toHaveBeenCalled()
    expect(dispose).not.toHaveBeenCalled()

    const [onChange] = presentation.subscribe.mock.calls[0]!
    onChange(2, 1)
    visible.value = true
    await nextTick()
    expect(wrapper.text()).toBe('2')
    expect(controller.initialize).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('unsubscribes before disposing the integration', () => {
    const {scope, presentation, controller, unsubscribe} = setup()
    const dispose = vi.fn()
    scope.run(() => useIntegration(() => ({presentation, controller, dispose})))

    expect(dispose).not.toHaveBeenCalled()
    expect(unsubscribe).not.toHaveBeenCalled()
    scope.stop()

    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledOnce()
    expect(unsubscribe).toHaveBeenCalledBefore(dispose)
  })

  it('uses raw values and unsubscribes without a presenter or dispose callback', () => {
    const {scope, presentation, controller, unsubscribe} = setup()
    const {viewModel} = scope.run(() => useIntegration(() => ({presentation, controller})))!

    expect(viewModel.value).toBe(1)
    const [onChange] = presentation.subscribe.mock.calls[0]!
    onChange(2, 1)
    expect(viewModel.value).toBe(2)

    scope.stop()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})
