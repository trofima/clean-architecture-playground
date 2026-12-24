import {effectScope, shallowRef, watch, type ShallowRef} from 'vue'
import {onBeforeRouteLeave, onBeforeRouteUpdate} from 'vue-router'
import type {OrderFacade} from '@clean-architecture-playground/core'
import {useIntegration} from '@/common/integration'
import {makeOrderController, type OrderController} from './controller'
import {presentOrder, type OrderViewModel} from './presenter'

// Vue Router reuses the page across IDs. Each order owns its subscription until the ID changes or the page unmounts.
export const useOrder = (id: () => string, makeOrder: () => OrderFacade) => {
  const current = shallowRef<{viewModel: ShallowRef<OrderViewModel>, controller: OrderController}>()

  watch(id, (orderId, _, onCleanup) => {
    const scope = effectScope()
    onCleanup(() => scope.stop())
    current.value = scope.run(() => {
      const order = makeOrder()
      return useIntegration(() => ({
        controller: makeOrderController(order, orderId),
        presentation: order.presentation,
        present: presentOrder,
        dispose: () => order.dispose(),
      }))
    })
  }, {immediate: true})

  const confirmClose = () => current.value?.controller.confirmClose() ?? true
  onBeforeRouteLeave(confirmClose)
  onBeforeRouteUpdate(confirmClose)
  return current
}
