export const formatDate = (isoDate) => {
  if (!isoDate) return ''
  const [date, time] = isoDate.split('T')
  const [hours, minutes] = time.split(':')
  return `${date}, ${hours}:${minutes}`
}

const usd = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'})

export const formatSum = (sum) => usd.format(sum)
