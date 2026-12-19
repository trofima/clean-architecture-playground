import {memo} from 'react'
import {StyleSheet, View} from 'react-native'
import {ActivityIndicator, Avatar, Card, Chip, IconButton, Text, useTheme} from 'react-native-paper'
import {statusColors} from '@/common/theme'
import type {PresentedOrderListItem} from './presenter'

export interface OrderListController {
  initialize: () => Promise<void>
  refresh: () => Promise<void>
  loadMore: () => Promise<void>
  remove: (id: string) => Promise<void>
  open: (id: string) => Promise<void>
}

interface OrderListItemProps {
  order: PresentedOrderListItem
  controller: OrderListController
}

export const OrderListItemCard = memo(({order, controller}: OrderListItemProps) => {
  const theme = useTheme()
  const paymentStyle = statusColors[order.paymentTone]
  const fulfillmentStyle = statusColors[order.fulfillmentTone]

  return (
    <Card
      mode="outlined"
      style={[styles.card, order.updating && styles.cardUpdating]}
      disabled={order.updating}
      onPress={() => void controller.open(order.id)}
      testID={`order-item-${order.id}`}
    >
      <Card.Content style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.identity}>
            <Avatar.Text
              size={36}
              label={order.userInitial}
              style={{backgroundColor: theme.colors.secondary}}
            />
            <View style={styles.nameBlock}>
              <View style={styles.nameRow}>
                <Text variant="titleMedium" numberOfLines={1}>{order.userName}</Text>
                <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
                  #{order.id}
                </Text>
              </View>
              <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
                {order.createdDate}
              </Text>
            </View>
          </View>

          <View style={styles.trailing}>
            <Text variant="titleMedium" style={styles.sum}>{order.sum}</Text>
            {order.updating ? (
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
                onPress={() => void controller.remove(order.id)}
              />
            )}
          </View>
        </View>

        <View style={styles.chipsRow}>
          <Chip
            compact
            style={{backgroundColor: paymentStyle.background}}
            textStyle={[styles.chipText, {color: paymentStyle.text}]}
          >
            {order.paymentStatus}
          </Chip>
          <Chip
            compact
            style={{backgroundColor: fulfillmentStyle.background}}
            textStyle={[styles.chipText, {color: fulfillmentStyle.text}]}
          >
            {order.fulfillmentStatus}
          </Chip>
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
  cardUpdating: {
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
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
})
