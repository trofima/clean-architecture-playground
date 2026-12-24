export const formatDate = (isoDate: string) => {
  // The backend accepts both T and space as timestamp separators.
  return isoDate.length < 16 ? isoDate : `${isoDate.slice(0, 10)}, ${isoDate.slice(11, 16)}`
}

const usd = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'})

export const formatCurrency = (sum: number) => usd.format(sum)
