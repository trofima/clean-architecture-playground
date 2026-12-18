// The backend's output boundary for one HTTP request: the presented outcome becomes the view model, a status and a body.
// How failures read to clients is decided here, from the facts the use cases present
export const makeHttpPresenter = () => {
  let viewModel
  const answer = (status, body) => {
    viewModel = {status, body}
  }
  const fail = (status, message, code) => answer(status, {message, code})

  return {
    get viewModel() {
      if (!viewModel) throw new Error('The use case presented no outcome')
      return viewModel
    },

    presentOrderPage: (page) => answer(200, page),
    presentInvalidPageQuery: ({maxLimit}) =>
      fail(400, `Page query must have a non-negative integer offset and a limit from 1 to ${maxLimit}`, 'invalid-page-query'),
    presentOrder: (order) => answer(200, order),
    presentOrderNotFound: (id) => fail(404, `Order "${id}" is not found`, 'not-found'),
    presentSavedOrder: (order) => answer(200, order),
    presentInvalidOrder: ({invalidFields}) => fail(400, `Order has invalid fields: ${invalidFields.join(', ')}`, 'invalid-order'),
    presentOrderRemoved: () => answer(204),
    presentUser: (user) => answer(200, user),
    presentUserNotFound: (id) => fail(404, `User "${id}" is not found`, 'not-found'),
    presentUsers: (users) => answer(200, users),
    presentInvalidUserIds: () => fail(400, 'User ids must be a list of strings', 'invalid-user-ids'),
  }
}
