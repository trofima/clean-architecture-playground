import {useLocalSearchParams} from 'expo-router'
import {OrderScreen} from '@/order'

export default function OrderRoute() {
  const {id} = useLocalSearchParams<{id: string | string[]}>()
  const orderId = Array.isArray(id) ? (id[0] ?? '') : (id ?? '')
  return <OrderScreen key={orderId} orderId={orderId} />
}
