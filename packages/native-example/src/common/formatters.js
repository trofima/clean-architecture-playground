// Created once and reused: Intl formatters are expensive to construct.
// Locale and time zone are the user's (tests pin them via LC_ALL and TZ)
const dateFormat = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'})
const sumFormat = new Intl.NumberFormat(undefined, {style: 'currency', currency: 'USD'})

export const formatDate = (isoDate) => isoDate ? dateFormat.format(new Date(isoDate)) : ''

export const formatSum = (sum) => sumFormat.format(sum)
