// Shown as stored, in UTC, to the minute: 2023-11-12, 08:12
export const formatDate = (isoDate: string) => {
  if (!isoDate) return ''
  const [date, time = ''] = isoDate.split('T')
  const [hours, minutes] = time.split(':')
  return `${date}, ${hours}:${minutes}`
}

// Created once and reused: Intl formatters are expensive to construct
const usd = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'})

export const formatSum = (sum: number) => usd.format(sum)
