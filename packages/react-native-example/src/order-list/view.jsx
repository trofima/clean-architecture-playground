import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import {ReactNativeLogo} from '../common/ReactNativeLogo.jsx'
import {cardShadow, colors, radii} from '../common/theme.js'
import {OrderListItem} from './OrderListItem.jsx'

export const OrderListView = ({viewModel, controller}) => (
  <View style={styles.screen}>
    <SafeAreaView style={styles.brandBanner} edges={['top', 'left', 'right']}>
      <View style={styles.accentBar} />
      <View style={styles.brandHeader}>
        <View style={styles.brandTitle}>
          <ReactNativeLogo size={42} />
          <View style={styles.brandText}>
            <Text style={styles.title}>React Native Example</Text>
            <Text style={styles.subtitle}>Clean Architecture Playground</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={viewModel.loading}
          onPress={controller.refresh}
          style={({pressed}) => [
            styles.btnPrimary,
            pressed && !viewModel.loading && styles.btnPrimaryPressed,
            viewModel.loading && styles.disabled,
          ]}
        >
          <Text style={styles.btnPrimaryText}>
            {viewModel.loading ? 'Refreshing...' : 'Refresh'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>

    <View style={styles.body}>
      <View style={styles.ordersCard}>
        <View style={styles.toolbar}>
          <Text style={styles.sectionTitle}>Order List</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>
              Total orders: <Text style={styles.countValue}>{viewModel.total}</Text>
            </Text>
          </View>
        </View>

        {viewModel.error
          ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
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
              refreshControl={(
                <RefreshControl
                  refreshing={viewModel.loading && !viewModel.isSkeleton && !viewModel.isLoadingMore}
                  onRefresh={controller.refresh}
                  tintColor={colors.brandPrimary}
                  colors={[colors.brandPrimary]}
                />
              )}
              onEndReached={() => {
                if (viewModel.canLoadMore) controller.loadMore()
              }}
              onEndReachedThreshold={0.3}
              ListFooterComponent={viewModel.isLoadingMore
                ? (
                  <View style={styles.loadingMore}>
                    <ActivityIndicator size="small" color={colors.brandPrimary} />
                    <Text style={styles.loadingMoreText}>Loading more orders...</Text>
                  </View>
                )
                : null}
            />
          )}
      </View>
    </View>
  </View>
)

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  brandBanner: {
    backgroundColor: colors.brandDark,
  },
  accentBar: {
    height: 3,
    backgroundColor: colors.brandCyan,
  },
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  brandTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  brandText: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.textOnDark,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.brandMutedOnDark,
  },
  btnPrimary: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.md,
    backgroundColor: colors.brandPrimary,
    borderWidth: 1,
    borderColor: colors.brandCyan,
  },
  btnPrimaryPressed: {
    backgroundColor: colors.brandPrimaryPressed,
  },
  btnPrimaryText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.55,
  },
  body: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
  },
  ordersCard: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
    ...cardShadow,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.bgSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  countPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.brandPrimarySoft,
    borderWidth: 1,
    borderColor: colors.brandPrimaryBorder,
  },
  countPillText: {
    fontSize: 13,
    color: colors.brandPrimary,
    fontVariant: ['tabular-nums'],
  },
  countValue: {
    fontWeight: '700',
  },
  errorBanner: {
    margin: 16,
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: colors.statusErrorBg,
    borderWidth: 1,
    borderColor: colors.statusErrorBorder,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.statusErrorText,
  },
  errorMessage: {
    marginTop: 4,
    fontSize: 14,
    color: colors.statusErrorText,
  },
  loadingMore: {
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  loadingMoreText: {
    fontSize: 13,
    color: colors.brandSlate,
  },
})
