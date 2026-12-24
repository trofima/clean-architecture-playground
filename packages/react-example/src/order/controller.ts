import type {SubmitEvent} from 'react'
import type {EditableOrderField, OrderFacade} from '@clean-architecture-playground/core'

export const makeOrderController = (order: Omit<OrderFacade, 'presentation' | 'dispose'>, id: string) => ({
  initialize: () => order.render(id),
  change: (field: EditableOrderField, value: string | null) => {
    if (value !== null) order.changeField(field, value)
  },
  close: () => order.close(),
  confirmClose: () => order.confirmClose(),
  save: (event: Pick<SubmitEvent, 'preventDefault'>) => {
    event.preventDefault()
    return order.save()
  },
})

export type OrderController = ReturnType<typeof makeOrderController>
