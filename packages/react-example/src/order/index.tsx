import {useEffect} from 'react'
import {useParams} from '@tanstack/react-router'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrder} from './presenter'
import {makeOrderController} from './controller'
import {useOrderBlocker} from './use-order-blocker'
import {OrderView} from './view'

const OrderScreen = ({orderId}: {orderId: string}) => {
  const {orderManagement} = useAppDependencies()

  useEffect(() => {
    document.title = `Order #${orderId} — React Example`
  }, [orderId])

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    return {
      controller: makeOrderController(order, id),
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)

  useOrderBlocker(controller)

  return viewModel && controller ? <OrderView viewModel={viewModel} controller={controller} /> : null
}

export const OrderPage = () => {
  const {id} = useParams({from: '/orders/$id'})
  return <OrderScreen key={id} orderId={id} />
}
