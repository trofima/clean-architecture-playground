import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatTableHarness } from '@angular/material/table/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import type { OrderDto, User } from './orders/data-access/order';
import { OrderList } from './orders/order-list/order-list';

describe('App', () => {
  const setUp = async (url: string) => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    const backend = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    // As on a page load, the router starts following the browser history (TestBed does not bootstrap the app)
    TestBed.inject(Router).initialNavigation();
    const overlays = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
    const orderDialog = () => overlays.getHarness(MatDialogHarness.with({ selector: '[role="dialog"]' }));

    return {
      harness,
      // Requests are sent once the app gets to them: wait for one, to answer it
      request: (url: string) => vi.waitFor(() => backend.expectOne(url)),
      eventually: (assertion: () => unknown) =>
        vi.waitFor(async () => {
          await harness.fixture.whenStable();
          await assertion();
        }),
      page: () => harness.routeDebugElement?.componentInstance as unknown,
      loader: TestbedHarnessEnvironment.loader(harness.fixture),
      overlays,
      orderDialog,
      hasOrderDialog: () => overlays.hasHarness(MatDialogHarness.with({ selector: '[role="dialog"]' })),
      title: () => TestBed.inject(Title).getTitle(),
    };
  };

  it('shows the order list at the root', async () => {
    const { page, title, hasOrderDialog } = await setUp('/');

    expect(page()).toBeInstanceOf(OrderList);
    expect(await hasOrderDialog()).toBe(false);
    expect(title()).toBe('Order List — Angular Example BP');
  });

  it('shows an order in a modal over the rendered order list when navigated directly to its url', async () => {
    const { loader, page, title, request, eventually, orderDialog } = await setUp('/orders/7');
    const order = makeOrderDto({ id: '7' });

    expect(page()).toBeInstanceOf(OrderList);
    (await request('/api/orders?offset=0&limit=10')).flush({ total: 1, list: [order] });
    (await request('/api/users?ids=1')).flush([user]);
    (await request('/api/orders/7')).flush(order);
    (await request('/api/users/1')).flush(user);

    await eventually(async () => {
      expect(await (await orderDialog()).getTitleText()).toBe('Order #7');
      expect(await (await loader.getHarness(MatTableHarness)).getRows()).toHaveLength(1);
    });
    expect(title()).toBe('Order #7 — Angular Example BP');
  });

  it('redirects unknown urls to the order list', async () => {
    const { page, hasOrderDialog } = await setUp('/unknown');

    expect(page()).toBeInstanceOf(OrderList);
    expect(await hasOrderDialog()).toBe(false);
  });

  it('keeps the order list rendered while editing an order in a modal and shows the saved status', async () => {
    const { loader, page, request, eventually, orderDialog, hasOrderDialog } = await setUp('/');
    const listPage = page();
    const order = makeOrderDto({ id: '1', paymentStatus: 'unpaid' });
    const firstRow = async () => (await (await loader.getHarness(MatTableHarness)).getRows())[0];
    (await request('/api/orders?offset=0&limit=10')).flush({ total: 1, list: [order] });
    (await request('/api/users?ids=1')).flush([user]);
    await eventually(async () =>
      expect(await (await firstRow()).getCellTextByColumnName()).toMatchObject({ paymentStatus: 'unpaid' }),
    );

    // A harness waits for the app to be stable, which it is not until the request it makes is answered
    void (await (await firstRow()).host()).click();
    (await request('/api/orders/1')).flush(order);
    (await request('/api/users/1')).flush(user);
    await eventually(async () => expect(await (await orderDialog()).getAllHarnesses(MatSelectHarness)).toHaveLength(2));
    // OrderList stays mounted and rendered behind the open modal
    expect(page()).toBe(listPage);
    expect(await (await loader.getHarness(MatTableHarness)).getRows()).toHaveLength(1);

    const dialog = await orderDialog();
    const [paymentStatus] = await dialog.getAllHarnesses(MatSelectHarness);
    await paymentStatus.clickOptions({ text: 'paid' });
    void (await dialog.getHarness(MatButtonHarness.with({ text: 'Save' }))).click();
    const save = await request('/api/orders/1');
    expect(save.request.body).toMatchObject({ id: '1', paymentStatus: 'paid' });
    save.flush({ ...save.request.body, updatedDate: '2024-01-03T00:00:00.000Z' });

    await eventually(async () => expect(await hasOrderDialog()).toBe(false));
    expect(page()).toBe(listPage);
    expect(await (await firstRow()).getCellTextByColumnName()).toMatchObject({ paymentStatus: 'paid' });
  });
});

const user: User = { id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48' };

const makeOrderDto = (overrides: Partial<OrderDto> = {}): OrderDto => ({
  id: '1',
  createdDate: '2024-01-01T00:00:00.000Z',
  updatedDate: '2024-01-02T00:00:00.000Z',
  user: '1',
  sum: 79.19,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48',
  ...overrides,
});
