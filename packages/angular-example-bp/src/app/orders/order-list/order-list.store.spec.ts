import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { Notifications } from '../../shared/notifications';
import type { OrderSummary, Page } from '../data-access/order';
import { OrdersApi } from '../data-access/orders-api';
import { makeOrder, makeOrderSummary, makePage } from '../testing/fixtures';
import { OrderListStore } from './order-list.store';

describe('OrderListStore', () => {
  const setUp = () => {
    const api = {
      listOrders: vi.fn((_query: { offset: number; limit: number }) => of(makePage([]))),
      removeOrder: vi.fn((_id: string) => of(undefined as void)),
    };
    const notifications = { error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: OrdersApi, useValue: api },
        { provide: Notifications, useValue: notifications },
      ],
    });
    return { store: TestBed.inject(OrderListStore), api, notifications };
  };

  /** A store with the given orders listed out of the total. */
  const setUpListed = (ids: string[], total = ids.length) => {
    const context = setUp();
    context.api.listOrders.mockReturnValueOnce(of(makePage(ids, total)));
    context.store.initialize();
    return context;
  };

  const ids = (orders: OrderSummary[]) => orders.map(({ id }) => id);

  describe('loading', () => {
    it('loads the first page of 10 orders once initialized, and only the first time', () => {
      const { store, api } = setUp();
      api.listOrders.mockReturnValueOnce(of(makePage(['1', '2'], 12)));

      store.initialize();
      store.initialize();

      expect(api.listOrders.mock.calls).toEqual([[{ offset: 0, limit: 10 }]]);
      expect(ids(store.orders())).toEqual(['1', '2']);
      expect(store.total()).toBe(12);
    });

    it('is loading until the page arrives', () => {
      const { store, api } = setUp();
      const page = new Subject<Page<OrderSummary>>();
      api.listOrders.mockReturnValueOnce(page);

      store.initialize();
      expect(store.loading()).toBe('list');

      page.next(makePage(['1']));
      expect(store.loading()).toBeUndefined();
    });

    it('loads the next page after the listed orders', () => {
      const { store, api } = setUpListed(['1', '2'], 4);
      api.listOrders.mockReturnValueOnce(of(makePage(['3', '4'], 4)));

      store.loadMore();

      expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 2, limit: 10 });
      expect(ids(store.orders())).toEqual(['1', '2', '3', '4']);
    });

    it('allows loading more only when there are more orders, nothing is loading and nothing failed', () => {
      const { store, api } = setUpListed(['1'], 2);
      expect(store.canLoadMore()).toBe(true);

      api.listOrders.mockReturnValueOnce(new Subject());
      store.loadMore();
      expect(store.canLoadMore()).toBe(false);
      store.loadMore();
      expect(api.listOrders).toHaveBeenCalledTimes(2);
    });

    it('does not load more when every order is listed', () => {
      const { store, api } = setUpListed(['1', '2'], 2);

      store.loadMore();

      expect(store.canLoadMore()).toBe(false);
      expect(api.listOrders).toHaveBeenCalledTimes(1);
    });

    it('refreshes every listed order, replacing them', () => {
      const { store, api } = setUpListed(['1', '2', '3'], 30);
      api.listOrders.mockReturnValueOnce(of(makePage(['1', '3'], 29)));

      store.refresh();

      expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 0, limit: 10 });
      expect(ids(store.orders())).toEqual(['1', '3']);
      expect(store.total()).toBe(29);
    });

    it('refreshes more than a page when more than a page is listed', () => {
      const listed = Array.from({ length: 15 }, (_, index) => String(index));
      const { store, api } = setUpListed(listed, 30);

      store.refresh();

      expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 0, limit: 15 });
    });

    it('cancels loading a page when refreshed', () => {
      const { store, api } = setUpListed(['1'], 20);
      const nextPage = new Subject<Page<OrderSummary>>();
      api.listOrders.mockReturnValueOnce(nextPage).mockReturnValueOnce(of(makePage(['1'], 20)));

      store.loadMore();
      store.refresh();

      expect(nextPage.observed).toBe(false);
      expect(store.loading()).toBeUndefined();
    });

    it('ignores the cancelled page and its failure, whenever they arrive', () => {
      const { store, api, notifications } = setUpListed(['1'], 20);
      const nextPage = new Subject<Page<OrderSummary>>();
      const refreshed = new Subject<Page<OrderSummary>>();
      api.listOrders.mockReturnValueOnce(nextPage).mockReturnValueOnce(refreshed);
      store.loadMore();
      store.refresh();

      nextPage.next(makePage(['before'], 20));
      refreshed.next(makePage(['refreshed'], 20));
      nextPage.next(makePage(['after'], 20));
      nextPage.error(new Error('Network error'));

      expect(ids(store.orders())).toEqual(['refreshed']);
      expect(store.error()).toBeUndefined();
      expect(notifications.error).not.toHaveBeenCalled();
    });

    it('loads the next page after the refreshed orders', () => {
      const { store, api } = setUpListed(['1', '2', '3'], 10);
      api.listOrders.mockReturnValueOnce(of(makePage(['1', '3'], 9)));
      store.refresh();

      store.loadMore();

      expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 2, limit: 10 });
    });

    [
      { description: 'of list showing no orders', listed: [], load: 'refresh', loading: 'list', loadingMore: false, refreshing: true },
      { description: 'of shown orders anew', listed: ['1'], load: 'refresh', loading: 'refresh', loadingMore: false, refreshing: true },
      { description: 'of more orders', listed: ['1'], load: 'loadMore', loading: 'more', loadingMore: true, refreshing: false },
    ].forEach(({ description, listed, load, loading, loadingMore, refreshing }) => {
      it(`tells the loading ${description}`, () => {
        const { store, api } = setUpListed(listed, 2);
        api.listOrders.mockReturnValueOnce(new Subject());

        if (load === 'refresh') store.refresh();
        else store.loadMore();

        expect(store.loading()).toBe(loading);
        expect(store.isLoading()).toBe(true);
        expect(store.loadingMore()).toBe(loadingMore);
        expect(store.refreshing()).toBe(refreshing);
      });
    });

    it('is neither loading more nor refreshing, while nothing loads', () => {
      const { store } = setUpListed(['1'], 2);

      expect(store.isLoading()).toBe(false);
      expect(store.loadingMore()).toBe(false);
      expect(store.refreshing()).toBe(false);
    });

    it('presents the current page and the total of pages', () => {
      const { store } = setUpListed(Array.from({ length: 12 }, (_, index) => String(index)), 23);

      expect(store.currentPage()).toBe(2);
      expect(store.totalPages()).toBe(3);
    });

    it('presents no pages when there are no orders', () => {
      const { store } = setUpListed([]);

      expect(store.currentPage()).toBe(0);
      expect(store.totalPages()).toBe(0);
    });
  });

  describe('load failure', () => {
    it('is the error of the list when nothing is listed', () => {
      const { store, api, notifications } = setUp();
      api.listOrders.mockReturnValueOnce(throwError(() => new Error('Network error')));

      store.initialize();

      expect(store.error()).toEqual({ message: 'Network error' });
      expect(store.loading()).toBeUndefined();
      expect(store.canLoadMore()).toBe(false);
      expect(notifications.error).not.toHaveBeenCalled();
    });

    it('is a notification when orders are listed, keeping them', () => {
      const { store, api, notifications } = setUpListed(['1'], 2);
      api.listOrders.mockReturnValueOnce(throwError(() => new Error('Network error')));

      store.loadMore();

      expect(store.error()).toBeUndefined();
      expect(ids(store.orders())).toEqual(['1']);
      expect(notifications.error).toHaveBeenCalledWith('Network error');
    });

    it('is cleared by loading again', () => {
      const { store, api } = setUp();
      api.listOrders.mockReturnValueOnce(throwError(() => new Error('Network error')));
      store.initialize();

      api.listOrders.mockReturnValueOnce(of(makePage(['1'])));
      store.refresh();

      expect(store.error()).toBeUndefined();
      expect(ids(store.orders())).toEqual(['1']);
    });
  });

  describe('removing', () => {
    it('removes an order from the list once the api has removed it', async () => {
      const { store, api } = setUpListed(['1', '2'], 5);
      const removal = new Subject<void>();
      api.removeOrder.mockReturnValueOnce(removal);

      const removed = store.remove('1');
      expect(store.isRemoving('1')).toBe(true);

      removal.next();
      removal.complete();
      await removed;

      expect(api.removeOrder).toHaveBeenCalledWith('1');
      expect(ids(store.orders())).toEqual(['2']);
      expect(store.total()).toBe(4);
      expect(store.isRemoving('1')).toBe(false);
    });

    it('keeps the order and notifies when removing fails', async () => {
      const { store, api, notifications } = setUpListed(['1']);
      api.removeOrder.mockReturnValueOnce(throwError(() => new Error('Forbidden')));

      await store.remove('1');

      expect(ids(store.orders())).toEqual(['1']);
      expect(store.isRemoving('1')).toBe(false);
      expect(notifications.error).toHaveBeenCalledWith('Forbidden');
    });

    it('ignores orders that are not listed or already being removed', async () => {
      const { store, api } = setUpListed(['1']);
      api.removeOrder.mockReturnValueOnce(new Subject());

      void store.remove('1');
      await store.remove('1');
      await store.remove('missing');

      expect(api.removeOrder).toHaveBeenCalledTimes(1);
    });

    it('loads the next page after the remaining orders', async () => {
      const { store, api } = setUpListed(['1', '2'], 4);

      await store.remove('1');
      store.loadMore();

      expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 1, limit: 10 });
    });

    it('keeps the refreshed list and notifies, when removing fails after a refresh', async () => {
      const { store, api, notifications } = setUpListed(['1', '2'], 2);
      const removal = new Subject<void>();
      api.removeOrder.mockReturnValueOnce(removal);
      api.listOrders.mockReturnValueOnce(of(makePage(['2', '1', '3'], 3)));

      const removed = store.remove('1');
      store.refresh();
      removal.error(new Error('Forbidden'));
      await removed;

      expect(ids(store.orders())).toEqual(['2', '1', '3']);
      expect(store.total()).toBe(3);
      expect(notifications.error).toHaveBeenCalledWith('Forbidden');
    });

    it('does not count an order out twice when the list was refreshed without it meanwhile', async () => {
      const { store, api } = setUpListed(['1', '2'], 2);
      const removal = new Subject<void>();
      api.removeOrder.mockReturnValueOnce(removal);
      api.listOrders.mockReturnValueOnce(of(makePage(['2'], 1)));

      const removed = store.remove('1');
      store.refresh();
      removal.complete();
      await removed;

      expect(ids(store.orders())).toEqual(['2']);
      expect(store.total()).toBe(1);
    });
  });

  describe('saved orders', () => {
    it('shows the statuses of a saved order', () => {
      const { store } = setUpListed(['5', '6']);

      store.applySavedOrder(makeOrder({ id: '5', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled' }));

      expect(store.orders()).toEqual([
        makeOrderSummary({ id: '5', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled' }),
        makeOrderSummary({ id: '6' }),
      ]);
    });

    it('leaves the list as it is for orders not listed or being removed', () => {
      const { store, api } = setUpListed(['5']);
      api.removeOrder.mockReturnValueOnce(new Subject());
      const listed = store.orders();

      store.applySavedOrder(makeOrder({ id: '7', paymentStatus: 'paid' }));
      void store.remove('5');
      store.applySavedOrder(makeOrder({ id: '5', paymentStatus: 'paid' }));

      expect(store.orders()).toBe(listed);
    });
  });
});
