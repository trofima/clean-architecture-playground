import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {createMemoryHistory, createRouter} from 'vue-router'
import {assert, describe, it, vi} from 'vitest'
import type {OrderPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {APP_DEPENDENCIES, type AppDependencies, type OrderManagementInstance} from '@/common/app-dependencies'
import {VuePrompter} from '@/dependencies/prompter'
import OrderPage from './index.vue'

const makeStubPresentation = (initial: OrderPresentation): PresentationContainer<OrderPresentation> => ({
  get: ((selector?: (p: OrderPresentation) => unknown) => (selector ? selector(initial) : initial)) as PresentationContainer<OrderPresentation>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

describe('OrderPage', () => {
  it('sets title, wires facade methods, guards route updates/leaves, and disposes on route change & unmount', async () => {
    let allowLeave = false
    const makeFakeOrder = (id: string) => ({
      presentation: makeStubPresentation({
        status: 'editing',
        order: {
          id,
          createdDate: '2024-01-01T00:00:00.000Z',
          updatedDate: '2024-01-01T00:00:00.000Z',
          user: {id: 'u1', name: 'Alice', billingAddress: 'Billing'},
          sum: 50,
          paymentStatus: 'unpaid',
          fulfillmentStatus: 'pending',
          shippingAddress: 'Old Address',
        },
        canSave: true,
        closeNeedsConfirmation: true,
        fieldErrors: {},
      }),
      render: vi.fn().mockResolvedValue(undefined),
      changeField: vi.fn(),
      save: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      confirmClose: vi.fn(async () => allowLeave),
      dispose: vi.fn(),
    })

    const createdOrders = [makeFakeOrder('7'), makeFakeOrder('8')]
    let callIdx = 0

    const dependencies: AppDependencies = {
      orderManagement: {
        makeOrder: vi.fn(() => createdOrders[callIdx++]!),
        makeOrderList: vi.fn(),
      } as unknown as OrderManagementInstance,
      orderList: {} as AppDependencies['orderList'],
      prompter: new VuePrompter(),
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {path: '/', name: 'order-list', component: {template: '<div>List</div>'}},
        {path: '/orders/:id', name: 'order', props: true, component: OrderPage},
      ],
    })
    await router.push('/orders/7')
    await router.isReady()

    const wrapper = mount(
      {template: '<router-view />'},
      {
        global: {
          plugins: [PrimeVue, router],
          provide: {[APP_DEPENDENCIES as symbol]: dependencies},
        },
      },
    )
    await nextTick()

    const firstOrder = createdOrders[0]!
    assert.equal(document.title, 'Order #7 — Vue Example')
    assert.deepEqual(firstOrder.render.mock.calls, [['7']])

    await wrapper.find('#shipping-address').setValue('Updated Address')
    assert.deepEqual(firstOrder.changeField.mock.calls, [['shippingAddress', 'Updated Address']])

    await wrapper.find('#back').trigger('click')
    assert.equal(firstOrder.close.mock.calls.length, 1)

    await wrapper.find('form').trigger('submit')
    assert.equal(firstOrder.save.mock.calls.length, 1)

    // Blocked route update (same component, different :id)
    await router.push('/orders/8')
    assert.equal(firstOrder.confirmClose.mock.calls.length, 1)
    assert.equal(router.currentRoute.value.fullPath, '/orders/7')

    // Allowed route update disposes first order and renders second order
    allowLeave = true
    await router.push('/orders/8')
    await nextTick()
    assert.equal(router.currentRoute.value.fullPath, '/orders/8')
    assert.equal(firstOrder.dispose.mock.calls.length, 1)
    assert.deepEqual(createdOrders[1]!.render.mock.calls, [['8']])
    assert.equal(document.title, 'Order #8 — Vue Example')

    // Blocked route leave
    allowLeave = false
    await router.push('/')
    assert.equal(createdOrders[1]!.confirmClose.mock.calls.length, 1)
    assert.equal(router.currentRoute.value.fullPath, '/orders/8')

    // Allowed route leave disposes active order
    allowLeave = true
    await router.push('/')
    await nextTick()
    assert.equal(router.currentRoute.value.fullPath, '/')
    assert.equal(createdOrders[1]!.dispose.mock.calls.length, 1)

    wrapper.unmount()
  })
})
