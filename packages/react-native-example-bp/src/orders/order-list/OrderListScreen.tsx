import {useCallback, useState} from 'react'
import {FlatList, RefreshControl, StyleSheet, View} from 'react-native'
import {router} from 'expo-router'
import {ActivityIndicator, Appbar, Chip, ProgressBar, Surface, Text, useTheme} from 'react-native-paper'
import {notifyError, useUiStore} from '@/shared/confirmation-store'
import {ReactNativeLogo} from '@/shared/ReactNativeLogo'
import type {OrderSummary} from '../data-access/order'
import {toApiError} from '../data-access/orders-api'
import {PAGE_SIZE, useOrdersListQuery, useRemoveOrderMutation} from '../data-access/queries'
import {OrderListItemCard} from './OrderListItem'

export const OrderListScreen = () => {
  const theme = useTheme()
  const ask = useUiStore((state) => state.ask)
  const removingIds = useUiStore((state) => state.removingIds)

  const query = useOrdersListQuery()
  const removeOrder = useRemoveOrderMutation()

  const orders = query.data?.pages.flatMap((page) => page.list) ?? []
  const total = query.data?.pages.at(-1)?.total ?? 0
  const isLoading = query.isFetching
  const isLoadingMore = query.isFetchingNextPage
  // Loading the first page, or the list again, while it shows no orders
  const isFirstLoad = isLoading && !isLoadingMore && orders.length === 0
  const currentPage = orders.length ? Math.ceil(orders.length / PAGE_SIZE) : 0
  const totalPages = total ? Math.ceil(total / PAGE_SIZE) : 0
  // A failure is shown in place of the list only when there are no orders to show; otherwise it is notified
  const loadError = query.isError && !isLoading && orders.length === 0 ? toApiError(query.error) : undefined
  const canLoadMore = Boolean(query.hasNextPage) && !isLoading && !loadError
  // Pulled to refresh: the list's own refresh indicator spins only for that
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    const result = await query.refetch()
    if (result.isError && orders.length > 0) notifyError(toApiError(result.error).message)
  }

  const handlePullToRefresh = async () => {
    setRefreshing(true)
    try {
      await handleRefresh()
    } finally {
      setRefreshing(false)
    }
  }

  const handleLoadMore = async () => {
    const result = await query.fetchNextPage()
    if (result.isError && orders.length > 0) notifyError(toApiError(result.error).message)
  }

  const handleEndReached = () => {
    if (canLoadMore) void handleLoadMore()
  }

  const openOrder = useCallback((order: OrderSummary) => {
    if (removingIds.includes(order.id)) return
    router.push({pathname: '/orders/[id]', params: {id: order.id}})
  }, [removingIds])

  const handleRemove = useCallback(async (order: OrderSummary) => {
    if (removingIds.includes(order.id)) return
    const confirmed = await ask({
      title: 'Remove order?',
      message: `Are you sure you want to remove order #${order.id}?`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (!confirmed) return
    removeOrder.mutate(order.id)
  }, [ask, removeOrder, removingIds])

  const listHeader = (
    <View style={styles.headerContent}>
      <View style={styles.kpiRow}>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            TOTAL ORDERS
          </Text>
          <Text variant="headlineSmall" style={styles.kpiValue}>{total}</Text>
        </Surface>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            LOADED
          </Text>
          <Text variant="headlineSmall" style={styles.kpiValue}>{orders.length}</Text>
        </Surface>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            PAGE
          </Text>
          <Text variant="headlineSmall" style={[styles.kpiValue, {color: theme.colors.primary}]}>
            {currentPage}/{totalPages}
          </Text>
        </Surface>
      </View>

      {loadError && (
        <Surface
          mode="flat"
          accessibilityRole="alert"
          style={[styles.errorBanner, {backgroundColor: theme.colors.errorContainer}]}
        >
          <Text variant="titleSmall" style={{color: theme.colors.onErrorContainer}}>
            Failed to load orders
          </Text>
          <Text variant="bodyMedium" style={{color: theme.colors.onErrorContainer}}>
            {loadError.message}
            {loadError.code ? ` (${loadError.code})` : ''}
          </Text>
        </Surface>
      )}
    </View>
  )

  const listEmpty = isFirstLoad ? (
    <View style={styles.emptyState}>
      <ActivityIndicator size="large" accessibilityLabel="Loading orders" />
      <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>
        Loading orders...
      </Text>
    </View>
  ) : !loadError ? (
    <View style={styles.emptyState}>
      <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>
        No orders found.
      </Text>
    </View>
  ) : undefined

  const listFooter = (
    <View style={styles.footer}>
      <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
        Page {currentPage}/{totalPages} · {orders.length} of {total}
      </Text>

      {isLoadingMore && (
        <View style={styles.loadingMore}>
          <ActivityIndicator size="small" />
          <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
            Loading more...
          </Text>
        </View>
      )}
    </View>
  )

  return (
    <View style={[styles.screen, {backgroundColor: theme.colors.background}]}>
      <Appbar.Header elevated>
        <View style={styles.logoWrap}>
          <ReactNativeLogo size={28} />
        </View>
        <Appbar.Content title="Orders" subtitle="React Native · Expo" />
        <Chip compact style={styles.modeChip}>Best Practices</Chip>
        <Appbar.Action
          icon="refresh"
          accessibilityLabel="Refresh"
          disabled={isLoading}
          onPress={() => void handleRefresh()}
        />
      </Appbar.Header>

      {isLoading && <ProgressBar indeterminate />}

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={({item}) => (
          <OrderListItemCard
            order={item}
            isRemoving={removingIds.includes(item.id)}
            onOpen={openOrder}
            onRemove={(order) => void handleRemove(order)}
          />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter}
        contentContainerStyle={styles.listContent}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.2}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handlePullToRefresh()}
          />
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  logoWrap: {
    marginLeft: 12,
    marginRight: 4,
  },
  modeChip: {
    marginRight: 4,
  },
  listContent: {
    padding: 16,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  headerContent: {
    marginBottom: 14,
    gap: 12,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  kpiValue: {
    fontWeight: '700',
  },
  errorBanner: {
    padding: 14,
    borderRadius: 12,
    gap: 4,
  },
  emptyState: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  footer: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 10,
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
})
