import {useLocalSearchParams} from 'expo-router'
import {OrderDetailScreen} from '@/orders/order-detail/OrderDetailScreen'

export default function OrderRoute() {
  const {id} = useLocalSearchParams<{id: string | string[]}>()
  const orderId = Array.isArray(id) ? (id[0] ?? '') : (id ?? '')
  return <OrderDetailScreen key={orderId} id={orderId} />
}
