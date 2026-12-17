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
    backButton: {
      label: 'Back',
      disabled: isBusy,
    },
    saveButton: {
      label: status === 'saving' ? 'Saving...' : 'Save',
      disabled: !presentation.canSave,
    },
    disabled: status === 'saving',
    data: hasContent ? formatData(presentation.order) : undefined,
    fields: presentFields(hasContent ? presentation.fieldErrors : {}),
    error: status === 'failed' ? presentError(presentation.error) : undefined,
  }
}

const editableFields = ['paymentStatus', 'fulfillmentStatus', 'shippingAddress']

// Every editable field gets its validity and an error message to show, empty when it is valid
const presentFields = (fieldErrors) => Object.fromEntries(editableFields.map((name) => [name, {
  error: fieldErrors[name]?.message ?? '',
  invalid: Boolean(fieldErrors[name]),
}]))

const formatData = ({user, createdDate, updatedDate, sum, shippingAddress, ...rest}) => ({
  ...rest,
  shippingAddress: shippingAddress ?? '',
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
