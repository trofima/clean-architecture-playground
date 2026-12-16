import './view.css'
import {useOnVisible} from '../common/use-on-visible.js'
import {OrderListItem} from './OrderListItem.jsx'

const LoadMoreTrigger = ({onVisible}) => {
  const ref = useOnVisible(onVisible)
  return <div ref={ref} className="load-more-trigger" aria-hidden="true" />
}

export const OrderListView = ({viewModel, controller}) => (
  <div className="order-list-page">
    <h1>React Example</h1>
    <div className="order-page-header">
      <h2>Order List</h2>
      <button
        type="button"
        className="add-order-button"
        disabled={viewModel.loading}
        onClick={controller.refresh}
      >
        {viewModel.loading ? 'Refreshing...' : 'Refresh orders'}
      </button>
    </div>

    <p>Total orders: <span>{viewModel.total}</span></p>

    <div className="head-of-list">
      <div><p>User Name</p></div>
      <div className="create-date"><p>Created Date</p></div>
      <div className="sum"><p>Sum</p></div>
      <div className="payment-status"><p>Payment</p></div>
      <div className="fulfillment-status"><p>Fulfillment</p></div>
    </div>

    <ul className="order-list">
      <div className="list">
        {viewModel.error
          ? (
            <div role="alert">
              <strong>Failed to load orders</strong>
              <p>
                {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
              </p>
            </div>
          )
          : viewModel.list.map((order) => (
            <OrderListItem
              key={order.id}
              itemData={order}
              isSkeleton={viewModel.isSkeleton}
              controller={controller}
            />
          ))
        }
      </div>
    </ul>

    {/* Re-created after every page load, so it loads the next page as long as it stays in view */}
    {viewModel.canLoadMore && <LoadMoreTrigger onVisible={controller.loadMore} />}

    {viewModel.isLoadingMore && (
      <p role="status">Loading more orders...</p>
    )}
  </div>
)
