import type {EditableOrderField, OrderFacade} from '@clean-architecture-playground/core'

type OrderActions = Pick<OrderFacade, 'render' | 'changeField' | 'close' | 'confirmClose' | 'save'>

export const makeOrderController = (order: OrderActions, id: string) => ({
  initialize: () => order.render(id),
  change: (field: EditableOrderField, value: string | undefined) => order.changeField(field, value ?? ''),
  close: () => order.close(),
  confirmClose: () => order.confirmClose(),
  save: () => order.save(),
})

export type OrderController = ReturnType<typeof makeOrderController>
