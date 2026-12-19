import {useCallback, useState} from 'react'
import {FlatList, RefreshControl, StyleSheet, View} from 'react-native'
import {ActivityIndicator, Appbar, Chip, ProgressBar, Surface, Text, useTheme} from 'react-native-paper'
import {ReactNativeLogo} from '@/common/ReactNativeLogo'
import {OrderListItemCard, type OrderListController} from './OrderListItem'
import type {OrderListViewModel} from './presenter'

interface OrderListViewProps {
  viewModel: OrderListViewModel
  controller: OrderListController
}

export const OrderListView = ({viewModel, controller}: OrderListViewProps) => {
  const theme = useTheme()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await controller.refresh()
    } finally {
      setRefreshing(false)
    }
  }, [controller])

  const handleEndReached = useCallback(() => {
    if (viewModel.canLoadMore) void controller.loadMore()
  }, [controller, viewModel.canLoadMore])

  const listHeader = (
    <View style={styles.headerContent}>
      <View style={styles.kpiRow}>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            TOTAL ORDERS
          </Text>
          <Text variant="headlineSmall" style={styles.kpiValue}>{viewModel.total}</Text>
        </Surface>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            LOADED
          </Text>
          <Text variant="headlineSmall" style={styles.kpiValue}>{viewModel.displayed}</Text>
        </Surface>
        <Surface mode="flat" style={styles.kpiCard}>
          <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>
            PAGE
          </Text>
          <Text variant="headlineSmall" style={[styles.kpiValue, {color: theme.colors.primary}]}>
            {viewModel.currentPage}/{viewModel.totalPages}
          </Text>
        </Surface>
      </View>

      {viewModel.error && !viewModel.list.length && (
        <Surface
          mode="flat"
          accessibilityRole="alert"
          style={[styles.errorBanner, {backgroundColor: theme.colors.errorContainer}]}
        >
          <Text variant="titleSmall" style={{color: theme.colors.onErrorContainer}}>
            Failed to load orders
          </Text>
          <Text variant="bodyMedium" style={{color: theme.colors.onErrorContainer}}>
            {viewModel.error.message}
            {viewModel.error.code ? ` (${viewModel.error.code})` : ''}
          </Text>
        </Surface>
      )}
    </View>
  )

  const listEmpty = viewModel.isFirstLoad ? (
    <View style={styles.emptyState}>
      <ActivityIndicator size="large" accessibilityLabel="Loading orders" />
      <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>
        Loading orders...
      </Text>
    </View>
  ) : !viewModel.error ? (
    <View style={styles.emptyState}>
      <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>
        No orders found.
      </Text>
    </View>
  ) : undefined

  const listFooter = (
    <View style={styles.footer}>
      <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
        Page {viewModel.currentPage}/{viewModel.totalPages} · {viewModel.displayed} of {viewModel.total}
      </Text>

      {viewModel.isLoadingMore && (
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
        <Chip compact style={styles.modeChip}>Clean Architecture</Chip>
        <Appbar.Action
          icon="refresh"
          accessibilityLabel="Refresh"
          disabled={viewModel.loading}
          onPress={() => void controller.refresh()}
        />
      </Appbar.Header>

      {viewModel.loading && <ProgressBar indeterminate />}

      <FlatList
        data={viewModel.list}
        keyExtractor={(item) => item.id}
        renderItem={({item}) => <OrderListItemCard order={item} controller={controller} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter}
        contentContainerStyle={styles.listContent}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.2}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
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
