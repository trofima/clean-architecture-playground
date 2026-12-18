import {DomainError, OrderRecord} from '@clean-architecture-playground/domain'

// Presents through: presentSavedOrder(order), presentOrderNotFound(id), presentInvalidOrder({invalidFields}).
// The backend owns when an order was last updated: whatever the client sends there is replaced
export const makeSaveOrder = ({orderStore, clock, presenter}) => async ({id, order}) => {
  if (!await orderStore.findOrder(id)) {
    presenter.presentOrderNotFound(id)
    return
  }
  try {
    const record = OrderRecord.make({...order, id, updatedDate: clock.now()})
    await orderStore.saveOrder(record)
    presenter.presentSavedOrder(record)
  } catch (error) {
    // Domain only says a record breaks its rules. Sent by a client, that means an invalid order
    if (!(error instanceof DomainError)) throw error
    presenter.presentInvalidOrder({invalidFields: error.invalidFields})
  }
}
