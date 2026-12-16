import reactLogo from '../assets/react-logo.svg'
import {useOnVisible} from '../common/use-on-visible.js'
import {OrderListItem} from './OrderListItem.jsx'
import styles from './view.module.css'

const LoadMoreTrigger = ({onVisible}) => {
  const ref = useOnVisible(onVisible)
  return <div ref={ref} className={styles.loadMoreTrigger} aria-hidden="true" />
}

export const OrderListView = ({viewModel, controller}) => (
  <main className={styles.page}>
    <header className={styles.brandHeader}>
      <div className={styles.brandTitle}>
        <img src={reactLogo} alt="React logo" className={styles.brandLogo} />
        <div>
          <h1>React Example</h1>
          <p className={styles.subtitle}>Clean Architecture Playground</p>
        </div>
      </div>

      <button
        type="button"
        className={styles.btnPrimary}
        disabled={viewModel.loading}
        onClick={controller.refresh}
      >
        {viewModel.loading ? 'Refreshing...' : 'Refresh orders'}
      </button>
    </header>

    <section className={styles.ordersCard} aria-label="Order list">
      <div className={styles.toolbar}>
        <h2>Order List</h2>
        <span className={styles.countPill}>
          Total orders: <strong>{viewModel.total}</strong>
        </span>
      </div>

      <div className={styles.tableHead} aria-hidden="true">
        <span>User Name</span>
        <span>Created Date</span>
        <span>Sum</span>
        <span>Payment</span>
        <span>Fulfillment</span>
        <span />
      </div>

      {viewModel.error ? (
        <div className={styles.errorBanner} role="alert">
          <strong>Failed to load orders</strong>
          <p>
            {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
          </p>
        </div>
      ) : (
        <ul className={styles.orderList}>
          {viewModel.list.map((order) => (
            <OrderListItem
              key={order.id}
              itemData={order}
              isSkeleton={viewModel.isSkeleton}
              controller={controller}
            />
          ))}
        </ul>
      )}
    </section>

    {/* Re-created after every page load, so it loads the next page as long as it stays in view */}
    {viewModel.canLoadMore && <LoadMoreTrigger onVisible={controller.loadMore} />}

    {viewModel.isLoadingMore && (
      <p className={styles.loadingMore} role="status">Loading more orders...</p>
    )}
  </main>
)
