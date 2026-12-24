import type {AppOrderList} from '@/common/app-context'

export const makeOrderListController = (list: Pick<AppOrderList, 'renderOnce' | 'update' | 'openOrder' | 'removeOrder'>) => ({
  initialize: () => list.renderOnce(),
  refresh: () => list.update({refresh: true}),
  loadMore: () => list.update(),
  remove: (id: string) => list.removeOrder(id),
  open: (id: string) => list.openOrder(id),
})

export type OrderListController = ReturnType<typeof makeOrderListController>
