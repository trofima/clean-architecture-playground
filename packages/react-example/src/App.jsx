import {useEffect, useSyncExternalStore} from 'react'
import {OrderManagementContext} from './common/order-management-context.js'
import {usePreserveScroll} from './common/use-preserve-scroll.js'
import {appNavigator} from './dependencies/navigator.js'
import {OrderList} from './order-list/index.jsx'
import {Order} from './order/index.jsx'

export const App = ({orderManagement}) => {
  const route = useSyncExternalStore(appNavigator.subscribe, appNavigator.getSnapshot)
  const isOrderOpen = route.pathname === '/order'
  const orderId = route.query.id

  usePreserveScroll(isOrderOpen)

  useEffect(() => {
    document.title = isOrderOpen
      ? `Order #${orderId} — React Example`
      : 'Order List — React Example'
  }, [isOrderOpen, orderId])

  return (
    <OrderManagementContext.Provider value={orderManagement}>
      {/* The list stays mounted while an order is open, so it keeps its state and receives order updates */}
      <div hidden={isOrderOpen}>
        <OrderList />
      </div>

      {isOrderOpen && <Order key={orderId} orderId={orderId} />}
    </OrderManagementContext.Provider>
  )
}
