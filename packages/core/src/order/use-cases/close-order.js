export const CloseOrder = ({confirmClose, navigator}) => async () => {
  if (await confirmClose()) await navigator.close()
}
