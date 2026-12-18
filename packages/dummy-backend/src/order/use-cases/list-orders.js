import {PageQuery} from '../page-query.js'

// Presents through: presentOrderPage({list, total}), presentInvalidPageQuery({maxLimit})
export const makeListOrders = ({orderStore, presenter}) => async (query) => {
  if (!PageQuery.isValid(query)) presenter.presentInvalidPageQuery({maxLimit: PageQuery.maxLimit})
  else presenter.presentOrderPage(await orderStore.listOrders({offset: query.offset, limit: query.limit}))
}
