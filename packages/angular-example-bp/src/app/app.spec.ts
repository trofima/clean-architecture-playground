import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatTableHarness } from '@angular/material/table/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import type { OrderDto, User } from './orders/data-access/order';
import { OrderDetail } from './orders/order-detail/order-detail';
import { OrderList } from './orders/order-list/order-list';

describe('App', () => {
  const setUp = async (url: string) => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    const backend = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    // As on a page load, the router starts following the browser history (TestBed does not bootstrap the app)
    TestBed.inject(Router).initialNavigation();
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
      title: () => TestBed.inject(Title).getTitle(),
    };
  };

  it('shows the order list at the root', async () => {
    const { page, title } = await setUp('/');

    expect(page()).toBeInstanceOf(OrderList);
    expect(title()).toBe('Order List — Angular Example BP');
  });

  it('shows an order at its url', async () => {
    const { harness, page, title, request, eventually } = await setUp('/orders/7');

    expect(page()).toBeInstanceOf(OrderDetail);
    (await request('/api/orders/7')).flush(makeOrderDto({ id: '7' }));
    (await request('/api/users/1')).flush(user);
    await eventually(() => expect(harness.routeNativeElement?.textContent).toContain('Order #7'));
    expect(title()).toBe('Order #7 — Angular Example BP');
  });

  it('redirects unknown urls to the order list', async () => {
    const { page } = await setUp('/unknown');

    expect(page()).toBeInstanceOf(OrderList);
  });

  it('shows an order saved on its page in the order list', async () => {
    const { loader, page, request, eventually } = await setUp('/');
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
    await eventually(async () => expect(await loader.getAllHarnesses(MatSelectHarness)).toHaveLength(2));
    const [paymentStatus] = await loader.getAllHarnesses(MatSelectHarness);
    await paymentStatus.clickOptions({ text: 'paid' });
    void (await loader.getHarness(MatButtonHarness.with({ text: 'Save' }))).click();
    const save = await request('/api/orders/1');
    expect(save.request.body).toMatchObject({ id: '1', paymentStatus: 'paid' });
    save.flush({ ...save.request.body, updatedDate: '2024-01-03T00:00:00.000Z' });

    await eventually(() => expect(page()).toBeInstanceOf(OrderList));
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
