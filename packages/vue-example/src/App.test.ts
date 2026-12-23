import {flushPromises, mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import App from './App.vue'
import {HttpOrderStore} from './dependencies/http-order-store'
import {HttpUserStore} from './dependencies/http-user-store'
import {VueNavigator} from './dependencies/navigator'
import {VueNotifier} from './dependencies/notifier'
import {VuePrompter} from './dependencies/prompter'
import {createMemoryHistory, makeAppRouter} from './router'

const orders = Array.from({length: 11}, (_, index) => ({
  id: String(index + 1),
  createdDate: '2023-01-29T08:12:01.000Z',
  updatedDate: '2023-02-03T08:12:01.000Z',
  user: '5',
  sum: 395.95,
  paymentStatus: 'paid' as const,
  fulfillmentStatus: 'fulfilled' as const,
  shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
}))
const user = {id: '5', name: 'Alice', billingAddress: '123 St'}

describe('App and router', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('keeps loaded pages until the app unmounts', async () => {
    const router = makeAppRouter(createMemoryHistory())
    const orderStore = new HttpOrderStore()
    const userStore = new HttpUserStore()
    const listOrders = vi.spyOn(orderStore, 'listOrders').mockImplementation(async ({offset, limit}) => ({
      list: orders.slice(offset, offset + limit),
      total: orders.length,
    }))
    vi.spyOn(orderStore, 'getOrder').mockResolvedValue(orders[0]!)
    vi.spyOn(userStore, 'getUsers').mockResolvedValue([user])
    vi.spyOn(userStore, 'getUser').mockResolvedValue(user)
    const prompter = new VuePrompter()
    const orderManagement = makeOrderManagement({
      orderStore, userStore, prompter, navigator: new VueNavigator(router), notifier: new VueNotifier(),
    })
    const makeList = vi.spyOn(orderManagement, 'makeOrderList')
    await router.push('/')
    const wrapper = mount(App, {
      props: {dependencies: {orderManagement, prompter}},
      global: {plugins: [PrimeVue, ToastService, router], stubs: {Teleport: true}},
    })
    await flushPromises()
    assert.lengthOf(wrapper.findAll('tbody tr'), 10)
    const list = makeList.mock.results[0]!.value
    const dispose = vi.spyOn(list, 'dispose')
    await list.update()
    assert.lengthOf(wrapper.findAll('tbody tr'), 11)

    await router.push('/orders/1')
    await flushPromises()
    assert.equal(router.currentRoute.value.fullPath, '/orders/1')
    assert.include(wrapper.text(), 'Order #1')
    expect(dispose).not.toHaveBeenCalled()

    await router.push('/')
    await flushPromises()
    assert.equal(document.title, 'Order List — Vue Example')
    assert.lengthOf(wrapper.findAll('tbody tr'), 11)
    expect(makeList).toHaveBeenCalledOnce()
    expect(listOrders).toHaveBeenCalledTimes(2)

    wrapper.unmount()
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('redirects unknown paths to / and restores saved scroll positions', async () => {
    const router = makeAppRouter(createMemoryHistory())
    await router.push('/unknown/path')
    assert.equal(router.currentRoute.value.fullPath, '/')

    const scroll = router.options.scrollBehavior!
    assert.deepEqual(scroll(router.currentRoute.value, router.currentRoute.value, {left: 0, top: 120}), {left: 0, top: 120})
    assert.deepEqual(scroll(router.currentRoute.value, router.currentRoute.value, null), {top: 0})

    // Default history creation works too
    const defaultRouter = makeAppRouter()
    assert.isDefined(defaultRouter)
  })
})
