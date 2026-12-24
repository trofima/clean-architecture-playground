export const formatDate = (isoDate: string) => {
  if (!isoDate) return ''
  const [date, time] = isoDate.split('T')
  if (!time) return date ?? ''
  const [hours, minutes] = time.split(':')
  return `${date}, ${hours}:${minutes}`
}

const usd = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'})

export const formatCurrency = (sum: number) => usd.format(sum)
