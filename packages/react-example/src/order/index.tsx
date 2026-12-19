import {useEffect} from 'react'
import {useBlocker, useParams} from '@tanstack/react-router'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrder} from './presenter'
import {OrderView, type OrderController} from './view'

const OrderScreen = ({orderId}: {orderId: string}) => {
  const {orderManagement} = useAppDependencies()

  useEffect(() => {
    document.title = `Order #${orderId} — React Example`
  }, [orderId])

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    const controller: OrderController = {
      initialize: () => order.render(id),
      change: (field, value) => order.changeField(field, value),
      close: () => order.close(),
      confirmClose: () => order.confirmClose(),
      save: () => order.save(),
    }

    return {
      controller,
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)

  // Ask core to confirm leaving however the user leaves (Back button, browser back, or link)
  useBlocker({
    shouldBlockFn: async () => {
      if (!controller) return false
      const canLeave = await controller.confirmClose()
      return !canLeave
    },
    enableBeforeUnload: false,
  })

  return viewModel && controller ? <OrderView viewModel={viewModel} controller={controller} /> : null
}

export const OrderPage = () => {
  const {id} = useParams({from: '/orders/$id'})
  return <OrderScreen key={id} orderId={id} />
}
