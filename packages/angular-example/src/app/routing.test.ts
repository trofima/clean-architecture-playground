import { assert, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { SpyLocation, provideLocationMocks } from '@angular/common/testing';
import { By, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { makeOrderManagement, type OrderQuery, type OrderRecord, type UserRecord } from '@clean-architecture-playground/core';
import { App } from './app';
import { appConfig } from './app.config';
import { AngularNavigator } from './dependencies/navigator';
import { AngularNotifier } from './dependencies/notifier';
import { AngularPrompter } from './dependencies/prompter';
import { ORDER_MANAGEMENT } from './dependencies/order-management';
import { OrderListPage } from './order-list/order-list-page';
import { ORDER_LIST } from './order-list/order-list';
import { OrderPage } from './order/order-page';

suite('app routing', () => {
  test('shows the order list at the root', async () => {
    const app = await setUp();

    assert.isDefined(app.orderListPage());
    assert.isUndefined(app.orderPage());
    assert.strictEqual(app.title(), 'Order List — Angular Example');
  });

  test('redirects unknown urls to the order list', async () => {
    const app = await setUp('/unknown');

    assert.strictEqual(app.router.url, '/');
    assert.isDefined(app.orderListPage());
  });

  test('opens the order from the url in place of the list', async () => {
    const app = await setUp();

    await app.navigator.openOrder('5');
    await app.settle();

    assert.strictEqual(app.router.url, '/orders/5');
    assert.strictEqual(app.orderPage()?.id(), '5');
    assert.isUndefined(app.orderListPage());
    assert.strictEqual(app.title(), 'Order #5 — Angular Example');
  });

  test('closes an opened order by going back to the list', async () => {
    const app = await setUp();
    await app.navigator.openOrder('5');
    await app.settle();

    await app.navigator.close();
    await app.settle();

    assert.strictEqual(app.router.url, '/');
    assert.isUndefined(app.orderPage());
    assert.isDefined(app.orderListPage());
    assert.strictEqual(app.title(), 'Order List — Angular Example');

    app.location.forward();
    await app.settle();
    assert.strictEqual(app.router.url, '/orders/5', 'the order stays in history to go forward to');
  });

  test('closes an order opened by a direct link by replacing it with the list', async () => {
    const app = await setUp('/orders/1');

    await app.navigator.close();
    await app.settle();

    assert.strictEqual(app.router.url, '/');
    assert.isDefined(app.orderListPage());

    app.location.back();
    await app.settle();
    assert.strictEqual(app.router.url, '/', 'no history entry is left to go back to');
  });

  test('shows the list as it was left when coming back from an order, without reloading it', async () => {
    const app = await setUp();
    await TestBed.inject(ORDER_LIST).update();
    await app.settle();
    const loads = app.orderStore.listOrders.mock.calls.length;
    await app.navigator.openOrder('5');
    await app.settle();

    await app.navigator.close();
    await app.settle();

    assert.strictEqual(app.listedRows(), 20);
    assert.strictEqual(app.orderStore.listOrders.mock.calls.length, loads);
  });

  test('loads the list only when it is shown', async () => {
    const app = await setUp('/orders/1');
    assert.strictEqual(app.orderStore.listOrders.mock.calls.length, 0, 'not while the order is open');

    await app.navigator.close();
    await app.settle();

    assert.deepEqual(app.orderStore.listOrders.mock.calls.map(([query]) => query), [{ offset: 0, limit: 10 }]);
    assert.strictEqual(app.listedRows(), 10);
  });
});

const setUp = async (initialUrl = '/') => {
  const orderStore = makeInstantOrderStore();
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideLocationMocks(),
      { provide: SpyLocation, useExisting: Location },
      {
        provide: ORDER_MANAGEMENT,
        useFactory: () => makeOrderManagement({
          orderStore,
          userStore: instantUserStore,
          notifier: TestBed.inject(AngularNotifier),
          prompter: TestBed.inject(AngularPrompter),
          navigator: TestBed.inject(AngularNavigator),
        }),
      },
    ],
  });

  const fixture = TestBed.createComponent(App);
  const router = TestBed.inject(Router);
  const location = TestBed.inject(SpyLocation);
  // The router reacts to popstate in a timeout, so let it run before waiting for the app to settle.
  // The instant stores answer in microtasks, which have run by then too.
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  // A page load: the browser starts at the url and the router syncs with it and starts listening to popstate
  location.setInitialPath(initialUrl);
  router.initialNavigation();
  await settle();

  return {
    navigator: TestBed.inject(AngularNavigator),
    orderStore,
    router,
    location,
    settle,
    title: () => TestBed.inject(Title).getTitle(),
    orderListPage: () => fixture.debugElement.query(By.directive(OrderListPage))?.componentInstance as OrderListPage | undefined,
    orderPage: () => fixture.debugElement.query(By.directive(OrderPage))?.componentInstance as OrderPage | undefined,
    listedRows: () => fixture.debugElement.queryAll(By.css('tr[mat-row]')).length,
  };
};

// The app's stores ask the backend: these answer at once
const users: UserRecord[] = [{ id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48' }];
const orders: OrderRecord[] = Array.from({ length: 25 }, (_, index) => ({
  id: String(index + 1),
  createdDate: '2023-01-01T00:00:00.000Z',
  updatedDate: '2023-01-02T00:00:00.000Z',
  user: '1',
  sum: 79.19,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48',
}));

const makeInstantOrderStore = () => ({
  listOrders: vi.fn(async ({ offset, limit }: OrderQuery) => ({
    total: orders.length,
    list: orders.slice(offset, offset + limit),
  })),
  getOrder: async (id: string) => orders.find((order) => order.id === id)!,
  saveOrder: async (order: OrderRecord) => order,
  removeOrder: async () => {},
});

const instantUserStore = {
  getUser: async (id: string) => users.find((user) => user.id === id)!,
  getUsers: async (ids: string[]) => users.filter((user) => ids.includes(user.id)),
};
