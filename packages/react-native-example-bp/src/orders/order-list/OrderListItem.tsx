import {memo} from 'react'
import {StyleSheet, View} from 'react-native'
import {ActivityIndicator, Avatar, Card, IconButton, Text, useTheme} from 'react-native-paper'
import {formatCurrency, formatDate} from '@/shared/formatters'
import type {OrderSummary} from '../data-access/order'
import {StatusChip} from '../ui/StatusChip'

interface OrderListItemProps {
  order: OrderSummary
  isRemoving: boolean
  onOpen: (order: OrderSummary) => void
  onRemove: (order: OrderSummary) => void
}

export const OrderListItemCard = memo(({order, isRemoving, onOpen, onRemove}: OrderListItemProps) => {
  const theme = useTheme()
  const initial = order.userName?.charAt(0).toUpperCase() ?? '?'

  return (
    <Card
      mode="outlined"
      style={[styles.card, isRemoving && styles.cardRemoving]}
      disabled={isRemoving}
      onPress={() => onOpen(order)}
      testID={`order-item-${order.id}`}
    >
      <Card.Content style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.identity}>
            <Avatar.Text
              size={36}
              label={initial}
              style={{backgroundColor: theme.colors.secondary}}
            />
            <View style={styles.nameBlock}>
              <View style={styles.nameRow}>
                <Text variant="titleMedium" numberOfLines={1}>{order.userName ?? ''}</Text>
                <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
                  #{order.id}
                </Text>
              </View>
              <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
                {formatDate(order.createdDate)}
              </Text>
            </View>
          </View>

          <View style={styles.trailing}>
            <Text variant="titleMedium" style={styles.sum}>{formatCurrency(order.sum)}</Text>
            {isRemoving ? (
              <ActivityIndicator
                size="small"
                accessibilityLabel="Removing order"
                style={styles.spinner}
              />
            ) : (
              <IconButton
                icon="trash-can-outline"
                size={20}
                iconColor={theme.colors.error}
                accessibilityLabel="Delete order"
                onPress={() => onRemove(order)}
              />
            )}
          </View>
        </View>

        <View style={styles.chipsRow}>
          <StatusChip status={order.paymentStatus} />
          <StatusChip status={order.fulfillmentStatus} />
        </View>
      </Card.Content>
    </Card>
  )
})

OrderListItemCard.displayName = 'OrderListItemCard'

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
  },
  cardRemoving: {
    opacity: 0.55,
  },
  content: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sum: {
    fontWeight: '600',
  },
  spinner: {
    marginHorizontal: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
})
