import {createFileRoute} from '@tanstack/react-router'
import {OrderDetailPage} from '@/orders/order-detail/OrderDetailPage'

const OrderRoute = () => {
  const {id} = Route.useParams()
  // Another order is another page: its form starts anew
  return <OrderDetailPage key={id} id={id} />
}

export const Route = createFileRoute('/orders/$id')({
  component: OrderRoute,
})
