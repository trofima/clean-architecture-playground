import {flushPromises, mount} from '@vue/test-utils'
import {createPinia} from 'pinia'
import {QueryClient, VueQueryPlugin} from '@tanstack/vue-query'
import {assert, describe, it, vi} from 'vitest'
import App from '@/App.vue'
import {createMemoryHistory, makeAppRouter} from '@/router'
import {useUiStore} from '@/shared/ui.store'
import type {Order, OrderSummary} from './orders/data-access/order'
import type {OrdersApiClient} from './orders/data-access/orders-api'
import {ORDERS_API} from './orders/data-access/queries'

const sampleOrder: Order = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  updatedDate: '2024-01-02T12:00:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Old Address',
  user: {id: 'u1', name: 'Alice', billingAddress: 'Billing Ave'},
}

const sampleSummary: OrderSummary = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  userName: 'Alice',
}

const mountApp = async (api: OrdersApiClient, initialUrl = '/') => {
  const router = makeAppRouter(createMemoryHistory())
  await router.push(initialUrl)
  await router.isReady()
  const pinia = createPinia()
  const queryClient = new QueryClient({
    defaultOptions: {queries: {retry: false, refetchOnWindowFocus: false}},
  })

  const wrapper = mount(App, {
    global: {
      plugins: [pinia, [VueQueryPlugin, {queryClient}], router],
      provide: {[ORDERS_API as symbol]: api},
    },
  })
  await flushPromises()
  return {wrapper, router, pinia}
}

describe('Vue Example BP app flows', () => {
  it('lists orders, opens detail, validates shipping address live, saves, and updates cache', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn().mockImplementation(async (order: Order) => order),
      removeOrder: vi.fn().mockResolvedValue(undefined),
    }

    const {wrapper, router} = await mountApp(api, '/')
    assert.include(wrapper.text(), 'Alice')

    await wrapper.find('tbody tr').trigger('click')
    await vi.waitFor(() => {
      assert.equal(router.currentRoute.value.fullPath, '/orders/1')
      assert.isTrue(wrapper.find('#shipping-address').exists())
    }, {timeout: 5000})

    const addressInput = wrapper.find('#shipping-address')
    await addressInput.setValue('   ')
    await vi.waitFor(() => {
      assert.include(wrapper.text(), 'Shipping address is required')
    })

    await addressInput.setValue('New Address')
    await flushPromises()
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() => {
      assert.equal(router.currentRoute.value.fullPath, '/')
    }, {timeout: 5000})

    assert.equal((api.saveOrder as ReturnType<typeof vi.fn>).mock.calls.length, 1)
    assert.equal((api.listOrders as ReturnType<typeof vi.fn>).mock.calls.length, 1)
    wrapper.unmount()
  })

  it('asks before discarding unsaved changes when leaving an order', async () => {
    const api: OrdersApiClient = {
      listOrders: vi.fn().mockResolvedValue({total: 1, list: [sampleSummary]}),
      getOrder: vi.fn().mockResolvedValue(sampleOrder),
      saveOrder: vi.fn(),
      removeOrder: vi.fn(),
    }

    const {wrapper, router} = await mountApp(api, '/orders/1')
    const uiStore = useUiStore()

    await wrapper.find('#shipping-address').setValue('Modified')
    await flushPromises()

    const navigationPromise = router.push('/')
    await flushPromises()
    assert.equal(uiStore.pending?.title, 'Discard changes?')
    uiStore.answer(false)
    await navigationPromise
    assert.equal(router.currentRoute.value.fullPath, '/orders/1')

    const secondNavigation = router.push('/')
    await flushPromises()
    uiStore.answer(true)
    await secondNavigation
    assert.equal(router.currentRoute.value.fullPath, '/')
    wrapper.unmount()
  })
})
