import {StyleSheet} from 'react-native'
import {Chip} from 'react-native-paper'
import {statusColors} from '@/shared/theme'
import type {FulfillmentStatus, PaymentStatus} from '../data-access/order'

export const StatusChip = ({status}: {status: PaymentStatus | FulfillmentStatus}) => {
  const tone = status === 'paid' || status === 'fulfilled' ? statusColors.success : statusColors.pending

  return (
    <Chip
      compact
      style={{backgroundColor: tone.background}}
      textStyle={[styles.text, {color: tone.text}]}
    >
      {status}
    </Chip>
  )
}

const styles = StyleSheet.create({
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
})
