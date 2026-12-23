import type {OrderListFacade} from '@clean-architecture-playground/core'

type OrderListActions = Pick<OrderListFacade, 'render' | 'update' | 'openOrder' | 'removeOrder'>

export const makeOrderListController = (orderList: OrderListActions) => {
  const open = (id: string) => orderList.openOrder(id)

  const handleKeyDown = (id: string, event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    return open(id)
  }

  const remove = (id: string, event: MouseEvent) => {
    event.stopPropagation()
    return orderList.removeOrder(id)
  }

  return {
    initialize: () => orderList.render({pageSize: 10}),
    refresh: () => orderList.update({refresh: true}),
    loadMore: () => orderList.update(),
    open,
    handleKeyDown,
    remove,
  }
}

export type OrderListController = ReturnType<typeof makeOrderListController>
