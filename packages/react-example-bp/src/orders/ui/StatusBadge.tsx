import {Badge} from '@/components/ui/badge'
import type {FulfillmentStatus, PaymentStatus} from '../data-access/order'

export const StatusBadge = ({status}: {status: PaymentStatus | FulfillmentStatus}) => {
  const isPositive = status === 'paid' || status === 'fulfilled'
  return (
    <Badge variant={isPositive ? 'success' : 'warning'}>
      <span
        aria-hidden="true"
        className={isPositive ? 'size-1.5 rounded-full bg-cyan-500' : 'size-1.5 rounded-full bg-amber-500'}
      />
      {status}
    </Badge>
  )
}
