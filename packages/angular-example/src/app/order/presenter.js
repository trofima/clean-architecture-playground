import {OrderPresentation} from '@clean-architecture-playground/core'

export const presentOrder = (presentation) => {
  const {data} = presentation
  return {
    ...presentation,
    dataIsEmpty: !data,
    hasFieldErrors: OrderPresentation.hasFieldErrors(presentation),
    data: data ? presentData(data) : {},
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
