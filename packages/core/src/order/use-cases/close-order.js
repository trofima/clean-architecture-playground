import {OrderPresentation} from '../order-presentation.js'

export const CloseOrder = ({presentation, navigator, notifier}) => async () => {
  if (presentation.get(OrderPresentation.hasChanges)) {
    const confirmed = await notifier.confirm(
      'Changes will be lost. Are you sure you want to close this order?',
      {type: 'warning'},
    )
    if (!confirmed) return
  }
  await navigator.close()
}
