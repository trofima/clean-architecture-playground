import {Pressable, StyleSheet, Text, View} from 'react-native'

export const OrderListItem = ({itemData, isSkeleton, controller}) => {
  const handleOpen = () => {
    if (!isSkeleton && !itemData.updating) controller.open(itemData.id)
  }

  const handleRemove = () => {
    if (!isSkeleton && !itemData.updating) controller.remove(itemData.id)
  }

  return (
    <Pressable
      style={[
        styles.row,
        itemData.updating && styles.updating,
      ]}
      disabled={isSkeleton || itemData.updating}
      onPress={handleOpen}
    >
      <View style={styles.mainInfo}>
        <Text style={styles.userName} numberOfLines={1}>
          {itemData.userName}
        </Text>
        <Text style={styles.meta}>
          {itemData.createdDate}
        </Text>
        <View style={styles.statusRow}>
          <Text style={styles.status}>{itemData.paymentStatus}</Text>
          <Text style={styles.status}>{itemData.fulfillmentStatus}</Text>
        </View>
      </View>

      <View style={styles.rightCol}>
        <Text style={styles.sum}>
          {isSkeleton ? itemData.sum : `$${itemData.sum}`}
        </Text>
        {!isSkeleton && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete order"
            disabled={itemData.updating}
            style={[styles.deleteButton, itemData.updating && styles.disabled]}
            onPress={handleRemove}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  updating: {
    opacity: 0.5,
  },
  mainInfo: {
    flex: 1,
    marginRight: 12,
    gap: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  meta: {
    fontSize: 13,
    color: '#6b7280',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  status: {
    fontSize: 12,
    color: '#374151',
    textTransform: 'capitalize',
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 8,
  },
  sum: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#b91c1c',
  },
  disabled: {
    opacity: 0.4,
  },
})
