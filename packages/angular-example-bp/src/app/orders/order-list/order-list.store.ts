import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, filter, firstValueFrom, pipe, switchMap, tap } from 'rxjs';
import { Notifications } from '../../shared/notifications';
import type { ApiError, Order, OrderSummary } from '../data-access/order';
import { OrdersApi, toApiError } from '../data-access/orders-api';

interface OrderListState {
  orders: OrderSummary[];
  total: number;
  pageSize: number;
  /** Which load is running: of a list showing no orders, of more orders or a refresh of the shown ones. */
  loading: 'list' | 'more' | 'refresh' | undefined;
  initialized: boolean;
  /** Only set when the list has nothing to show: with orders listed, a failure is a notification. */
  error: ApiError | undefined;
  removingIds: string[];
}

const initialState: OrderListState = {
  orders: [],
  total: 0,
  pageSize: 10,
  loading: undefined,
  initialized: false,
  error: undefined,
  removingIds: [],
};

type LoadKind = 'refresh' | 'next-page';

/**
 * The loaded orders. Provided in root, so the list keeps its state while an order is open
 * and reflects the orders saved there.
 */
export const OrderListStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ orders, total, pageSize, loading, error }) => {
    const hasMore = computed(() => orders().length < total());
    return {
      hasMore,
      currentPage: computed(() => Math.ceil(orders().length / pageSize())),
      totalPages: computed(() => Math.ceil(total() / pageSize())),
      isLoading: computed(() => loading() !== undefined),
      canLoadMore: computed(() => hasMore() && !loading() && !error()),
      loadingMore: computed(() => loading() === 'more'),
      // Loading more orders is shown below the list, not on the refresh button
      refreshing: computed(() => loading() === 'list' || loading() === 'refresh'),
    };
  }),
  withMethods((store, api = inject(OrdersApi), notifications = inject(Notifications)) => {
    const isListed = (id: string) => store.orders().some((order) => order.id === id);
    const isRemoving = (id: string) => store.removingIds().includes(id);

    // A refresh cancels the page being loaded: its orders are reloaded anyway
    const load = rxMethod<LoadKind>(
      pipe(
        filter((kind) => kind === 'refresh' || !store.loading()),
        switchMap((kind) => {
          const listed = store.orders().length;
          const query =
            kind === 'refresh'
              ? { offset: 0, limit: Math.max(listed, store.pageSize()) }
              : { offset: listed, limit: store.pageSize() };
          // Refreshing a list that shows no orders loads it anew
          const loading = kind === 'next-page' ? 'more' : listed ? 'refresh' : 'list';
          patchState(store, { loading, error: undefined });

          return api.listOrders(query).pipe(
            tap(({ list, total }) =>
              patchState(store, (state) => ({
                orders: kind === 'refresh' ? list : [...state.orders, ...list],
                total,
                loading: undefined,
              })),
            ),
            catchError((failure: unknown) => {
              const error = toApiError(failure);
              patchState(store, { loading: undefined, error: listed ? undefined : error });
              if (listed) notifications.error(error.message);
              return EMPTY;
            }),
          );
        }),
      ),
    );

    return {
      isRemoving,

      /** Loads the first page, unless the list was loaded before. */
      initialize() {
        if (store.initialized()) return;
        patchState(store, { initialized: true });
        load('refresh');
      },

      /** Reloads every listed order. */
      refresh() {
        load('refresh');
      },

      loadMore() {
        if (store.canLoadMore()) load('next-page');
      },

      async remove(id: string) {
        if (!isListed(id) || isRemoving(id)) return;
        patchState(store, (state) => ({ removingIds: [...state.removingIds, id] }));
        try {
          await firstValueFrom(api.removeOrder(id), { defaultValue: undefined });
          // The list may have been refreshed without the order meanwhile
          if (isListed(id))
            patchState(store, (state) => ({
              orders: state.orders.filter((order) => order.id !== id),
              total: state.total - 1,
            }));
        } catch (failure) {
          notifications.error(toApiError(failure).message);
        } finally {
          patchState(store, (state) => ({ removingIds: state.removingIds.filter((removing) => removing !== id) }));
        }
      },

      /** Shows the statuses of an order saved elsewhere. */
      applySavedOrder({ id, paymentStatus, fulfillmentStatus }: Order) {
        if (!isListed(id) || isRemoving(id)) return;
        patchState(store, (state) => ({
          orders: state.orders.map((order) =>
            order.id === id ? { ...order, paymentStatus, fulfillmentStatus } : order,
          ),
        }));
      },
    };
  }),
);
