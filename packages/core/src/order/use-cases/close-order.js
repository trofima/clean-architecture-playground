export const makeCloseOrder = ({confirmClose, navigator, notifier}) => async () => {
  if (!await confirmClose()) return
  try {
    await navigator.close()
  } catch (error) {
    await notifier.showNotification({type: 'error', message: error.message})
  }
}
