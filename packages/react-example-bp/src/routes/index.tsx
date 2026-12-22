import {createFileRoute} from '@tanstack/react-router'
import {OrderListPage} from '@/orders/order-list/OrderListPage'

export const Route = createFileRoute('/')({
  component: OrderListPage,
})
