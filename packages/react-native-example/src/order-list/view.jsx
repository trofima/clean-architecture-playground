import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import {OrderListItem} from './OrderListItem.jsx'

export const OrderListView = ({viewModel, controller}) => (
  <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <View>
        <Text style={styles.title}>React Native Example</Text>
        <Text style={styles.subtitle}>Total orders: {viewModel.total}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={viewModel.loading}
        style={[styles.refreshButton, viewModel.loading && styles.disabled]}
        onPress={controller.refresh}
      >
        <Text style={styles.refreshText}>
          {viewModel.loading ? 'Refreshing...' : 'Refresh orders'}
        </Text>
      </Pressable>
    </View>

    {viewModel.error
      ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Failed to load orders</Text>
          <Text style={styles.errorMessage}>
            {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
          </Text>
        </View>
      )
      : (
        <FlatList
          data={viewModel.list}
          keyExtractor={(item) => item.id}
          renderItem={({item}) => (
            <OrderListItem
              itemData={item}
              isSkeleton={viewModel.isSkeleton}
              controller={controller}
            />
          )}
          refreshing={viewModel.loading && !viewModel.isSkeleton && !viewModel.isLoadingMore}
          onRefresh={controller.refresh}
          onEndReached={() => {
            if (viewModel.canLoadMore) controller.loadMore()
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={viewModel.isLoadingMore
            ? (
              <View style={styles.footer}>
                <ActivityIndicator size="small" />
                <Text style={styles.footerText}>Loading more orders...</Text>
              </View>
            )
            : null}
        />
      )}
  </SafeAreaView>
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  refreshButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#111827',
  },
  refreshText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  errorBox: {
    margin: 16,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#b91c1c',
  },
  errorMessage: {
    fontSize: 14,
    color: '#b91c1c',
    marginTop: 4,
  },
  footer: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    fontSize: 13,
    color: '#6b7280',
  },
})
