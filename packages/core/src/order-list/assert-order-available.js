import {InputError} from '../errors/input-error.js'
import {OrderListPresentation, makeOrderNotInListError} from './order-list-presentation.js'

export const assertOrderAvailable = (presentation, id) => {
  if (!presentation.get(OrderListPresentation.hasOrder, id))
    throw makeOrderNotInListError(id)
  if (presentation.get(OrderListPresentation.isOrderUpdating, id))
    throw new InputError(`Order "${id}" is being updated`, {code: 'order-is-updating'})
}
