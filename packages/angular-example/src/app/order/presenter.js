export const presentOrder = (presentation) => {
  const {status, order, canSave, fieldErrors, error} = presentation
  const hasContent = status === 'editing' || status === 'saving'
  return {
    ...presentation,
    loading: status === undefined || status === 'loading' || status === 'saving',
    dataIsEmpty: !hasContent,
    canSave: Boolean(canSave),
    hasFieldErrors: Boolean(fieldErrors && Object.keys(fieldErrors).length > 0),
    data: hasContent ? presentData(order) : {},
    error: status === 'failed' ? error : undefined,
  }
}

const presentData = ({createdDate, updatedDate, sum, user, ...rest}) => ({
  ...rest,
  user: user.name,
  billingAddress: user.billingAddress,
  createdDate: formatDate(createdDate),
  updatedDate: formatDate(updatedDate),
  sum: formatSum(sum),
})

const formatDate = (isoDate) => {
  if (!isoDate) return ''
  const [date, time] = isoDate.split('T')
  const [hours, minutes] = time.split(':')
  return `${date}, ${hours}:${minutes}`
}

const formatSum = (sum) => Number(sum).toFixed(2).toString()
