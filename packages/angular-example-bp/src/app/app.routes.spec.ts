import { manualChangeDetection } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatTableHarness } from '@angular/material/table/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { makeOrder } from './orders/testing/fixtures';

describe('Order routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows the saved status in the original list without fetching the list again', async () => {
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/');
    // TestBed does not bootstrap the app. Listen for history changes when the dialog navigates back.
    router.initialNavigation();
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    const overlays = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
    const { user, ...fields } = makeOrder();
    const order = { ...fields, user: user.id };
    http.expectOne('/api/orders?offset=0&limit=10').flush({ total: 1, list: [order] });
    http.expectOne(`/api/users?ids=${user.id}`).flush([user]);

    const table = await loader.getHarness(MatTableHarness);
    const [row] = await table.getRows();
    expect(await row.getCellTextByColumnName()).toMatchObject({ paymentStatus: 'unpaid' });

    // Let each action start its request before the harness waits for Angular to stabilize.
    await manualChangeDetection(async () => {
      await (await row.host()).click();
    });
    const url = `/api/orders/${order.id}`;
    const detail = await vi.waitFor(() => http.expectOne({ method: 'GET', url }));
    detail.flush(order);
    http.expectOne(`/api/users/${user.id}`).flush(user);

    const dialog = await overlays.getHarness(MatDialogHarness);
    const field = await dialog.getHarness(MatFormFieldHarness.with({ floatingLabelText: 'Payment Status' }));
    const payment = await field.getControl(MatSelectHarness);
    await payment!.clickOptions({ text: 'paid' });
    const save = await dialog.getHarness(MatButtonHarness.with({ text: 'Save' }));
    await manualChangeDetection(() => save.click());
    const update = await vi.waitFor(() => http.expectOne({ method: 'PUT', url }));
    expect(update.request.body).toMatchObject({ id: order.id, paymentStatus: 'paid' });
    update.flush({ ...order, paymentStatus: 'paid' });

    await vi.waitFor(() => expect(router.url).toBe('/'));
    expect(await overlays.hasHarness(MatDialogHarness)).toBe(false);
    expect(await row.getCellTextByColumnName()).toMatchObject({ paymentStatus: 'paid' });
  });
});
