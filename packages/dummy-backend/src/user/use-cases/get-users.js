import * as v from 'valibot'

// Presents through: presentUsers(users), presentInvalidUserIds()
export const makeGetUsers = ({userStore, presenter}) => async (ids) => {
  if (!v.is(idsSchema, ids)) presenter.presentInvalidUserIds()
  else presenter.presentUsers(await userStore.findUsers(ids))
}

const idsSchema = v.array(v.string())
