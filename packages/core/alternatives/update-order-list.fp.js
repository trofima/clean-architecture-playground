import {Atom} from '@borshch/utilities'
import {UserRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../src/errors/input-error.js'
import {OrderList} from '../src/order-list/order-list.js'
import {OrderPage} from '../src/dependencies/order-store/order-page.js'
import {readRecord} from '../src/dependencies/read-record.js'
import {UserStoreError} from '../src/dependencies/user-store/user-store.js'

/**
 * FP showcase of src/order-list/use-cases/update-order-list.js
 *
 * Same contract, same entities, different style:
 * - the use case is one pipeline of small, data-last functions;
 * - branching on `refresh` is data (a load mode), not if/else spread over the body;
 * - effects (atoms, stores, notifier, abort) are pushed to named edges of the pipeline.
 */
export const makeUpdateOrderList = ({orderList, orderStore, userStore, notifier, lifetime}) => {
  const currentLoad = Atom.of(undefined)

  return async ({refresh = false} = {}) => pipe(
    selectMode,
    tap(assertCanStart(orderList)),
    startLoad(currentLoad, lifetime),
    markLoading(orderList),
    runLoad({orderList, orderStore, userStore, notifier}),
  )(refresh)
}

/**
 * Load modes: everything that differs between "refresh" and "load next page".
 */
const LoadMode = {
  refresh: {getQuery: OrderList.getRefreshQuery, apply: OrderList.refresh, supersedes: true},
  nextPage: {getQuery: OrderList.getNextPageQuery, apply: OrderList.appendPage, supersedes: false},
}

const selectMode = (refresh) => refresh ? LoadMode.refresh : LoadMode.nextPage

const assertCanStart = (orderList) => ({supersedes}) => {
  if (!supersedes && deref(orderList, OrderList.isLoading))
    throw new InputError('Order list is already loading', {code: 'order-list-is-loading'})
}

const startLoad = (currentLoad, lifetime) => (mode) => {
  if (mode.supersedes) deref(currentLoad)?.abort()
  const {signal} = reset(currentLoad, new AbortController())
  return {mode, signal: AbortSignal.any([lifetime, signal])}
}

const markLoading = (orderList) => (load) => ({
  ...load,
  listBeforeLoading: swap(orderList, OrderList.setLoading, true),
})

const runLoad = ({orderList, orderStore, userStore, notifier}) => ({mode, signal, listBeforeLoading}) => pipeAsync(
  mode.getQuery,
  listOrders(orderStore, signal),
  OrderPage.make,
  tap(throwIfAborted(signal)),
  withUsers(userStore, signal),
  tap(throwIfAborted(signal)),
  (loaded) => swap(orderList, mode.apply, loaded),
)(listBeforeLoading)
  .then(nothing, unless(isAborted(signal), reportFailure({orderList, notifier}, listBeforeLoading)))

const listOrders = (orderStore, signal) => (query) => orderStore.listOrders(query, {signal})

const getUsers = (userStore, signal) => (page) => OrderPage.isEmpty(page)
  ? Promise.resolve([])
  : userStore.getUsers(OrderPage.getUniqueUserIds(page), {signal}).then((users) => readRecord(UserRecord.makeList, users, UserStoreError))

const withUsers = (userStore, signal) => (page) => getUsers(userStore, signal)(page)
  .then((users) => ({page, users}))

const reportFailure = ({orderList, notifier}, listBeforeLoading) => juxt(
  (error) => swap(orderList, OrderList.setError, error),
  when(() => OrderList.hasOrders(listBeforeLoading), ({message}) => notifier.showNotification({type: 'error', message})),
)

const throwIfAborted = (signal) => () => signal.throwIfAborted()
const isAborted = (signal) => () => signal.aborted

/**
 * FP utils
 * (don't want to add an fp lib just for this example)
 */

const pipe = (...fns) => (x) => fns.reduce((y, f) => f(y), x)
const pipeAsync = (...fns) => (x) => fns.reduce((promise, f) => promise.then(f), Promise.resolve(x))
const tap = (f) => (x) => {
  f(x)
  return x
}
const juxt = (...fns) => (x) => fns.map((f) => f(x))
const when = (predicate, f) => (x) => predicate(x) ? f(x) : undefined
const unless = (predicate, f) => when((x) => !predicate(x), f)
const nothing = () => {}

const deref = (ref, ...getter) => assertRef(ref).get(...getter)
const swap = (ref, f, ...args) => assertRef(ref).update(f, ...args)
const reset = (ref, value) => swap(ref, () => value)
const assertRef = (ref) => {
  if (ref instanceof Atom) return ref
  throw new Error(`Ref of type '${ref?.constructor.name}' is not supported`)
}
