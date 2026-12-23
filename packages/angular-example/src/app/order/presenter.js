import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrder = (presentation) => {
  const {status} = presentation
  const isBusy = status === 'loading' || status === 'saving'
  const hasContent = status === 'editing' || status === 'saving'

  return {
    state: hasContent
      ? 'content'
      : status === 'failed'
        ? 'error'
        : 'loading',
    closeButton: {
      label: 'Close',
      disabled: isBusy,
    },
    saveButton: {
      label: status === 'saving' ? 'Saving...' : 'Save',
      disabled: !presentation.canSave,
    },
    disabled: status === 'saving',
    data: hasContent ? formatData(presentation.order) : undefined,
    fieldErrors: hasContent ? presentation.fieldErrors : {},
    error: status === 'failed' ? presentError(presentation.error) : undefined,
  }
}

const formatData = ({user, createdDate, updatedDate, sum, ...rest}) => ({
  ...rest,
  user: user.name,
  billingAddress: user.billingAddress,
  createdDate: formatDate(createdDate),
  updatedDate: formatDate(updatedDate),
  sum: formatSum(sum),
})

const presentError = ({message, code}) => ({
  title: 'Order loading failed with error',
  description: code ? `${message} (${code})` : message,
})
