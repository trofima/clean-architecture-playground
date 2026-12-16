import {Pressable, StyleSheet, Text, View} from 'react-native'
import {ShimmerBar} from '../common/ShimmerBar.jsx'
import {colors, radii} from '../common/theme.js'

const isSuccessStatus = (status) => status === 'paid' || status === 'fulfilled'

const StatusBadge = ({status}) => {
  const success = isSuccessStatus(status)
  return (
    <View style={[styles.badge, success ? styles.badgeSuccess : styles.badgePending]}>
      <Text style={[styles.badgeText, success ? styles.badgeTextSuccess : styles.badgeTextPending]}>
        {status}
      </Text>
    </View>
  )
}

export const OrderListItem = ({itemData, isSkeleton, controller}) => {
  const handleOpen = () => {
    if (!isSkeleton && !itemData.updating) controller.open(itemData.id)
  }

  const handleRemove = () => {
    if (!isSkeleton && !itemData.updating) controller.remove(itemData.id)
  }

  return (
    <Pressable
      disabled={isSkeleton || itemData.updating}
      onPress={handleOpen}
      style={({pressed}) => [
        styles.row,
        pressed && !isSkeleton && !itemData.updating && styles.rowPressed,
        itemData.updating && styles.updating,
      ]}
    >
      <View style={styles.mainInfo}>
        {isSkeleton
          ? (
            <>
              <ShimmerBar width="68%" height={15} />
              <ShimmerBar width="50%" height={12} style={styles.shimmerGap} />
              <View style={styles.badgeRow}>
                <ShimmerBar width={66} height={22} />
                <ShimmerBar width={74} height={22} />
              </View>
            </>
          )
          : (
            <>
              <Text style={styles.userName} numberOfLines={1}>
                {itemData.userName}
              </Text>
              <Text style={styles.dateText} numberOfLines={1}>
                {itemData.createdDate}
              </Text>
              <View style={styles.badgeRow}>
                <StatusBadge status={itemData.paymentStatus} />
                <StatusBadge status={itemData.fulfillmentStatus} />
              </View>
            </>
          )}
      </View>

      <View style={styles.rightColumn}>
        {isSkeleton
          ? <ShimmerBar width={56} height={16} />
          : (
            <>
              <Text style={styles.sumText}>${itemData.sum}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete order"
                disabled={itemData.updating}
                onPress={handleRemove}
                style={({pressed}) => [
                  styles.deleteButton,
                  pressed && !itemData.updating && styles.deleteButtonPressed,
                  itemData.updating && styles.disabled,
                ]}
              >
                <Text style={styles.deleteText}>✕</Text>
              </Pressable>
            </>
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
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    backgroundColor: colors.bgSurface,
  },
  rowPressed: {
    backgroundColor: colors.brandPrimarySoft,
    borderLeftColor: colors.brandPrimary,
  },
  updating: {
    opacity: 0.55,
    backgroundColor: colors.bgSubtle,
  },
  mainInfo: {
    flex: 1,
    marginRight: 12,
    gap: 4,
  },
  shimmerGap: {
    marginTop: 4,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dateText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  badgeSuccess: {
    backgroundColor: colors.statusSuccessBg,
    borderColor: colors.statusSuccessBorder,
  },
  badgePending: {
    backgroundColor: colors.statusPendingBg,
    borderColor: colors.statusPendingBorder,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  badgeTextSuccess: {
    color: colors.statusSuccessText,
  },
  badgeTextPending: {
    color: colors.statusPendingText,
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  sumText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonPressed: {
    backgroundColor: colors.statusErrorBg,
    borderColor: colors.statusErrorBorder,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.statusErrorText,
  },
  disabled: {
    opacity: 0.4,
  },
})
