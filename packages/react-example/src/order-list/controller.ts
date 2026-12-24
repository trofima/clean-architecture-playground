import type {KeyboardEvent, MouseEvent} from 'react'
import type {AppOrderList} from '@/common/app-context'
import type {PresentedOrderListItem} from './presenter'

type Row = Pick<PresentedOrderListItem, 'id' | 'updating'>

export const makeOrderListController = (list: Pick<AppOrderList, 'renderOnce' | 'update' | 'openOrder' | 'removeOrder'>) => {
  const open = ({id, updating}: Row) => {
    if (!updating) return list.openOrder(id)
  }

  return {
    initialize: () => list.renderOnce(),
    refresh: () => list.update({refresh: true}),
    loadMore: () => list.update(),
    open,
    openByKey: (row: Row, event: Pick<KeyboardEvent, 'key' | 'target' | 'currentTarget' | 'preventDefault'>) => {
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      return open(row)
    },
    remove: ({id, updating}: Row, event: Pick<MouseEvent, 'stopPropagation'>) => {
      event.stopPropagation()
      if (!updating) return list.removeOrder(id)
    },
  }
}

export type OrderListController = ReturnType<typeof makeOrderListController>
