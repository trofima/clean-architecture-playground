// @vitest-environment jsdom
import {defineComponent, h, nextTick} from 'vue'
import {enableAutoUnmount, mount} from '@vue/test-utils'
import {createMemoryHistory, createRouter, RouterView} from 'vue-router'
import {afterEach, expect, it, vi} from 'vitest'
import {useOrder} from './use-order'

enableAutoUnmount(afterEach)

const makeFacade = () => {
  const unsubscribe = vi.fn()
  return {
    presentation: {
      get: () => ({status: 'loading' as const}),
      subscribe: vi.fn(() => unsubscribe),
      unsubscribe: vi.fn(),
    },
    unsubscribe,
    render: vi.fn(),
    changeField: vi.fn(),
    save: vi.fn(),
    close: vi.fn(),
    confirmClose: vi.fn().mockResolvedValue(true),
    dispose: vi.fn(),
  }
}

const setup = async () => {
  const first = makeFacade()
  const second = makeFacade()
  const makeOrder = vi.fn(() => second).mockReturnValueOnce(first)
  const Order = defineComponent({
    props: {id: {type: String, required: true}},
    setup(props) {
      useOrder(() => props.id, makeOrder)
      return () => null
    },
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {path: '/orders/:id', component: Order, props: true},
      {path: '/', component: {render: () => null}},
    ],
  })
  await router.push('/orders/1')
  mount(() => h(RouterView), {global: {plugins: [router]}})
  return {router, makeOrder, first, second}
}

it.each(['/orders/2', '/'])('keeps the active order when leaving for %s is declined', async destination => {
  const {router, makeOrder, first} = await setup()
  first.confirmClose.mockResolvedValue(false)
  await router.push(destination)

  expect(first.confirmClose).toHaveBeenCalledOnce()
  expect(router.currentRoute.value.path).toBe('/orders/1')
  expect(makeOrder).toHaveBeenCalledOnce()
  expect(first.dispose).not.toHaveBeenCalled()
})

it('disposes the previous order before loading another and asks the new order before leaving', async () => {
  const {router, first, second} = await setup()
  expect(first.render).toHaveBeenCalledExactlyOnceWith('1')
  await router.push('/orders/2')
  await nextTick()
  expect(first.unsubscribe).toHaveBeenCalledBefore(first.dispose)
  expect(first.dispose).toHaveBeenCalledBefore(second.render)
  expect(second.render).toHaveBeenCalledExactlyOnceWith('2')

  await router.push('/')
  await nextTick()
  expect(first.confirmClose).toHaveBeenCalledOnce()
  expect(second.confirmClose).toHaveBeenCalledOnce()
  expect(second.unsubscribe).toHaveBeenCalledOnce()
  expect(second.dispose).toHaveBeenCalledOnce()
})
