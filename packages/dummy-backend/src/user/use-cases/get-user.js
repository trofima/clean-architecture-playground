// Presents through: presentUser(user), presentUserNotFound(id)
export const makeGetUser = ({userStore, presenter}) => async (id) => {
  const user = await userStore.findUser(id)
  if (!user) presenter.presentUserNotFound(id)
  else presenter.presentUser(user)
}
