export const names = {
  plain: 'Plain JS', minimal: 'CA minimal', zustand: 'Zustand', pinia: 'Pinia', ngrx: 'NgRx Signals', ca: 'CA production',
}
export const stores = Object.keys(names)
export const alternatives = stores.filter(store => store !== 'minimal' && store !== 'ca')
export const workloads = ['edit', 'typing', '10', '100', '1000', '10000']
export const paths = workloads.flatMap(work => stores.map(store => store + '-' + work))

export const user = {id: 'userId', name: 'User Name', billingAddress: 'Billing address'}
export const record = {
  id: 'orderId', createdDate: '2024-01-01T00:00:00.000Z', updatedDate: '2024-01-02T00:00:00.000Z',
  user: user.id, sum: 123.45, paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: 'Original',
}
const event = (value, name = 'shippingAddress') => ({target: {name, value}})
const edits = [
  event('New address'), event(''), event('   '), event('Original'),
  event('paid', 'paymentStatus'), event('fulfilled', 'fulfillmentStatus'),
  event('unpaid', 'paymentStatus'), event('pending', 'fulfillmentStatus'),
]
const address = '123 Example Street, Suite 102, Springfield, XY 12345'
const typing = Array.from({length: 50}, (_, i) => event(address.slice(0, i + 1)))

export async function makeTask(name, consume) {
  const [store, work] = name.split('-')
  const implementation = await import('./' + store + '.mjs')
  let i = 0
  if (work === 'edit' || work === 'typing') {
    const change = await implementation.form({record, user}, consume)
    if (work === 'typing') return () => {
      for (const input of typing) change(input)
    }
    return () => change(edits[i++ % edits.length])
  }
  const size = Number(work)
  const records = Array.from({length: size}, (_, index) => ({...record, id: String(index)}))
  const update = await implementation.list({records, user}, consume)
  const saved = ['paid', 'unpaid'].map(paymentStatus => ({...records[size / 2], paymentStatus}))
  return () => update(saved[i++ % saved.length])
}
