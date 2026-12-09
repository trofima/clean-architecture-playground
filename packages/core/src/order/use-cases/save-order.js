import {InputError} from '../../errors/input-error.js'
import {OrderPresentation} from '../order-presentation.js'

export const SaveOrder = ({presentation, dataStore, navigator, notifier}) => async () => {
  if (!OrderPresentation.isEditable(presentation.get()))
    throw new InputError('Order is not editable', {code: 'order-not-editable'})
  if (OrderPresentation.hasFieldErrors(presentation.get()))
    throw new InputError('Order with field errors cannot be saved', {code: 'order-has-field-errors'})
  presentation.update(OrderPresentation.setLoading, true)
  try {
    const {data} = presentation.get()
    await dataStore.set('order', {...data, user: data.user.id})
    await navigator.close()
  } catch (error) {
    presentation.update(OrderPresentation.setLoading, false)
    await notifier.showNotification({type: 'error', message: error.message})
  }
}
