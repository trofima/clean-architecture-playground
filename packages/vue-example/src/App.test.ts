import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {assert, describe, it, vi} from 'vitest'
import type {OrderListPresentation, OrderPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import App from './App.vue'
import type {AppDependencies, OrderManagementInstance} from './common/app-dependencies'
import {VuePrompter} from './dependencies/prompter'
import {createMemoryHistory, makeAppRouter} from './router'

const makeStubPresentation = <T, >(value: T): PresentationContainer<T> => ({
  get: ((selector?: (p: T) => unknown) => (selector ? selector(value) : value)) as PresentationContainer<T>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

const makeDependencies = (): AppDependencies => {
  const fakeOrder = {
    presentation: makeStubPresentation<OrderPresentation>({status: 'loading'}),
    render: vi.fn().mockResolvedValue(undefined),
    changeField: vi.fn(),
    save: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    confirmClose: vi.fn().mockResolvedValue(true),
    dispose: vi.fn(),
  }
  return {
    orderManagement: {
      makeOrder: vi.fn(() => fakeOrder),
      makeOrderList: vi.fn(),
    } as unknown as OrderManagementInstance,
    orderList: {
      presentation: makeStubPresentation<OrderListPresentation>({
        orders: [],
        total: 0,
        page: 0,
        pageSize: 10,
        totalPages: 0,
        loading: undefined,
        hasMore: false,
        canLoadMore: false,
        error: undefined,
      }),
      renderOnce: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      removeOrder: vi.fn().mockResolvedValue(undefined),
      openOrder: vi.fn().mockResolvedValue(undefined),
      dispose: vi.fn(),
    },
    prompter: new VuePrompter(),
  }
}

describe('App and router', () => {
  it('routes /, /orders/:id, redirects unknown paths to /, and defines scrollBehavior', async () => {
    const router = makeAppRouter(createMemoryHistory())
    const dependencies = makeDependencies()

    await router.push('/unknown/path')
    await router.isReady()
    assert.equal(router.currentRoute.value.fullPath, '/')

    const wrapper = mount(App, {
      props: {dependencies},
      global: {
        plugins: [PrimeVue, ToastService, router],
        stubs: {Teleport: true},
      },
    })
    await nextTick()
    assert.include(wrapper.text(), 'Orders')

    await router.push('/orders/55')
    await nextTick()
    assert.equal(router.currentRoute.value.fullPath, '/orders/55')
    assert.include(wrapper.text(), 'Loading order...')

    const scroll = router.options.scrollBehavior!
    assert.deepEqual(scroll(router.currentRoute.value, router.currentRoute.value, {left: 0, top: 120}), {left: 0, top: 120})
    assert.deepEqual(scroll(router.currentRoute.value, router.currentRoute.value, null), {top: 0})

    // Default history creation works too
    const defaultRouter = makeAppRouter()
    assert.isDefined(defaultRouter)

    wrapper.unmount()
  })
})
