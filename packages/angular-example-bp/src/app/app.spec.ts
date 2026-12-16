import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatTableHarness } from '@angular/material/table/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { FAKE_BACKEND_LATENCY } from './backend/fake-backend.interceptor';
import { OrderDetail } from './orders/order-detail/order-detail';
import { OrderList } from './orders/order-list/order-list';

describe('App', () => {
  const setUp = async (url: string) => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: FAKE_BACKEND_LATENCY, useValue: 0 }],
    });
    const harness = await RouterTestingHarness.create(url);
    // As on a page load, the router starts following the browser history (TestBed does not bootstrap the app)
    TestBed.inject(Router).initialNavigation();
    return {
      harness,
      // The fake backend answers on a timer, which the app does not wait for to be stable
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
    const { harness, page, title, eventually } = await setUp('/orders/7');

    expect(page()).toBeInstanceOf(OrderDetail);
    await eventually(() => expect(harness.routeNativeElement?.textContent).toContain('Order #7'));
    expect(title()).toBe('Order #7 — Angular Example BP');
  });

  it('redirects unknown urls to the order list', async () => {
    const { page } = await setUp('/unknown');

    expect(page()).toBeInstanceOf(OrderList);
  });

  it('shows an order saved on its page in the order list', async () => {
    const { loader, page, eventually } = await setUp('/');
    const firstRow = async () => (await (await loader.getHarness(MatTableHarness)).getRows())[0];
    await eventually(async () =>
      expect(await (await firstRow()).getCellTextByColumnName()).toMatchObject({ paymentStatus: 'unpaid' }),
    );

    await (await (await firstRow()).host()).click();
    await eventually(async () => expect(await loader.getAllHarnesses(MatSelectHarness)).toHaveLength(2));
    const [paymentStatus] = await loader.getAllHarnesses(MatSelectHarness);
    await paymentStatus.clickOptions({ text: 'paid' });
    await (await loader.getHarness(MatButtonHarness.with({ text: 'Save' }))).click();

    await eventually(() => expect(page()).toBeInstanceOf(OrderList));
    expect(await (await firstRow()).getCellTextByColumnName()).toMatchObject({ paymentStatus: 'paid' });
  });
});
