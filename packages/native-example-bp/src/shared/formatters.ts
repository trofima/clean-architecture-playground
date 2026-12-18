// Built once: Intl formatters are costly to construct. Locale and time zone are the user's
const dateFormat = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'})
const sumFormat = new Intl.NumberFormat(undefined, {style: 'currency', currency: 'USD'})

export const formatDate = (isoDate: string) => isoDate ? dateFormat.format(new Date(isoDate)) : ''

export const formatSum = (sum: number) => sumFormat.format(sum)
