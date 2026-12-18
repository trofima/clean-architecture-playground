import {fulfillmentStatuses, paymentStatuses, type OrderRecord, type User} from './types.js'

// Seeded, so every start shows the same shop
const random = (() => {
  let seed = 20261218
  return () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31
    return seed / 2 ** 31
  }
})()

const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]

const streets = ['Shadow Root Rd', 'Custom Element Ave', 'Slot St', 'Template Ln', 'Lit Blvd', 'Part Pl']
const cities = ['Lisbon', 'Kyiv', 'Tel Aviv', 'Vilnius', 'Berlin', 'Krakow']
const address = () => `${pick(streets)}, ${1 + Math.floor(random() * 120)}, ${pick(cities)}`

export const mockUsers: User[] = [
  'Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Linus Torvalds', 'Margaret Hamilton', 'Tim Berners-Lee', 'Barbara Liskov',
].map((name, index) => ({id: `user-${index + 1}`, name, billingAddress: address()}))

const start = Date.parse('2026-01-05T09:00:00.000Z')
const day = 24 * 60 * 60 * 1000

export const mockOrders: OrderRecord[] = Array.from({length: 23}, (_, index) => {
  const created = start + index * 13 * day + Math.floor(random() * day)
  return {
    id: String(1001 + index),
    createdDate: new Date(created).toISOString(),
    updatedDate: new Date(created + Math.floor(random() * 5 * day)).toISOString(),
    user: pick(mockUsers).id,
    sum: Math.round(random() * 50000) / 100,
    paymentStatus: pick(paymentStatuses),
    fulfillmentStatus: pick(fulfillmentStatuses),
    shippingAddress: address(),
  }
}).reverse()
