import {cleanup, render} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {
  AppContext,
  makeAppOrderList,
  useAppDependencies,
  type AppDependencies,
  type OrderManagementInstance,
} from './app-context'
import {ReactNotifier} from '@/dependencies/notifier'

describe('makeAppOrderList', () => {
  it('renders once with pageSize 10 and keeps disposing under app control', async () => {
    let resolveRender!: () => void
    const renderPromise = new Promise<void>((resolve) => {
      resolveRender = resolve
    })
    const renderSpy = vi.fn(() => renderPromise)
    const disposeSpy = vi.fn()
    const updateSpy = vi.fn()

    const fakeFacade = {
      presentation: {get: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn()},
      render: renderSpy,
      update: updateSpy,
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
  afterEach(() => cleanup())

  it('returns provided dependencies inside AppContext.Provider', () => {
    const dependencies = {
      orderManagement: {} as OrderManagementInstance,
      orderList: {} as AppDependencies['orderList'],
      notifier: new ReactNotifier(vi.fn()),
    }
    let received: AppDependencies | undefined

    const Consumer = () => {
      received = useAppDependencies()
      return null
    }

    render(
      <AppContext.Provider value={dependencies}>
        <Consumer />
      </AppContext.Provider>,
    )

    assert.strictEqual(received, dependencies)
  })

  it('throws when used outside AppContext.Provider', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Consumer = () => {
      useAppDependencies()
      return null
    }

    assert.throws(() => render(<Consumer />), 'AppContext is not provided')
    errorSpy.mockRestore()
  })
})
