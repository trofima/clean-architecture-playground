import {defineComponent, h} from 'vue'
import {mount} from '@vue/test-utils'
import {assert, describe, it, vi} from 'vitest'
import {
  APP_DEPENDENCIES,
  makeAppOrderList,
  useAppDependencies,
  type AppDependencies,
  type OrderManagementInstance,
} from './app-dependencies'
import {VueNotifier} from '@/dependencies/notifier'

describe('makeAppOrderList', () => {
  it('renders once with pageSize 10 and keeps disposing under app control', async () => {
    let resolveRender!: () => void
    const renderPromise = new Promise<void>((resolve) => {
      resolveRender = resolve
    })
    const renderSpy = vi.fn(() => renderPromise)
    const disposeSpy = vi.fn()

    const fakeFacade = {
      presentation: {get: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn()},
      render: renderSpy,
      update: vi.fn(),
      openOrder: vi.fn(),
      removeOrder: vi.fn(),
      dispose: disposeSpy,
    }
    const orderManagement = {
      makeOrder: vi.fn(),
      makeOrderList: vi.fn(() => fakeFacade),
    } as unknown as OrderManagementInstance

    const {orderList, disposeAppOrderList} = makeAppOrderList(orderManagement)

    const first = orderList.renderOnce()
    const second = orderList.renderOnce()
    assert.strictEqual(first, second)
    assert.equal(renderSpy.mock.calls.length, 1)
    assert.deepEqual(renderSpy.mock.calls[0], [{pageSize: 10}])

    resolveRender()
    await first

    orderList.dispose()
    assert.equal(disposeSpy.mock.calls.length, 0)

    disposeAppOrderList()
    assert.equal(disposeSpy.mock.calls.length, 1)
  })
})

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
      orderList: {} as AppDependencies['orderList'],
      notifier: new VueNotifier(vi.fn()),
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
