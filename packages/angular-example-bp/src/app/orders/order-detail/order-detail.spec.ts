import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { manualChangeDetection } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatProgressBarHarness } from '@angular/material/progress-bar/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { Router, RouterOutlet, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { type Observable, Subject, of, throwError } from 'rxjs';
import { AppNavigator } from '../../shared/app-navigator';
import type { Order } from '../data-access/order';
import { OrdersApi } from '../data-access/orders-api';
import { OrderListStore } from '../order-list/order-list.store';
import { makeOrder } from '../testing/fixtures';
import { OrderModal } from './order-modal';
import { unsavedChangesGuard } from './unsaved-changes.guard';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class ListPage {}

describe('OrderDetail', () => {
  const setUp = async ({ order = of(makeOrder()) as Observable<Order>, url = '/orders/5' } = {}) => {
    const api = {
      getOrder: vi.fn((_id: string) => order),
      saveOrder: vi.fn((changed: Order) => of({ ...changed, updatedDate: '2025-01-01T00:00:00.000Z' })),
    };
    const orderList = { applySavedOrder: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: '',
              component: ListPage,
              children: [{ path: 'orders/:id', component: OrderModal, canDeactivate: [unsavedChangesGuard] }],
            },
          ],
          withComponentInputBinding(),
        ),
        { provide: OrdersApi, useValue: api },
        { provide: OrderListStore, useValue: orderList },
      ],
    });

    const harness = await RouterTestingHarness.create();
    // Not waiting for the app to be stable: it is not while the order is loading
    await TestBed.inject(Router).navigateByUrl(url);
    TestBed.tick();
    const overlays = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
    const orderDialog = () => overlays.getHarness(MatDialogHarness.with({ selector: '[role="dialog"]' }));
    const confirmDialog = () => overlays.getHarness(MatDialogHarness.with({ selector: '[role="alertdialog"]' }));
    const field = async (label: string) =>
      (await orderDialog()).getHarness(MatFormFieldHarness.with({ floatingLabelText: label }));

    return {
      api,
      orderList,
      harness,
      overlays,
      location: TestBed.inject(Location),
      text: () => (document.querySelector('[role="dialog"]')?.textContent ?? '').replace(/\s+/g, ' '),
      button: async (text: string | RegExp) => (await orderDialog()).getHarness(MatButtonHarness.with({ text })),
      input: async (label: string) => (await field(label)).getControl(MatInputHarness) as Promise<MatInputHarness>,
      select: async (label: string) => (await field(label)).getControl(MatSelectHarness) as Promise<MatSelectHarness>,
      field,
      orderDialog,
      hasOrderDialog: () => overlays.hasHarness(MatDialogHarness.with({ selector: '[role="dialog"]' })),
      dialog: confirmDialog,
      hasConfirmDialog: () => overlays.hasHarness(MatDialogHarness.with({ selector: '[role="alertdialog"]' })),
      /** Lets pending work finish, then waits for the app to be stable. */
      settle: async () => {
        await new Promise((resolve) => setTimeout(resolve));
        await harness.fixture.whenStable();
      },
    };
  };

  /**
   * Harnesses wait for the app to be stable after every step, which it is not while a request or a navigation
   * is pending: steps taken meanwhile only render what changed.
   */
  const whilePending = (steps: (render: () => Promise<void>) => Promise<void>) =>
    manualChangeDetection(() =>
      steps(async () => {
        await new Promise((resolve) => setTimeout(resolve));
        TestBed.tick();
      }),
    );

  type Context = Awaited<ReturnType<typeof setUp>>;

  const changeShippingAddress = async ({ input }: Context, value: string) =>
    (await input('Shipping Address')).setValue(value);

  it('loads the order of the url and shows its details', async () => {
    const { api, text, input, select } = await setUp();

    expect(api.getOrder).toHaveBeenCalledWith('5');
    expect(text()).toContain('Order #5');
    expect(text()).toContain('A Name · $1.13');
    expect(await (await input('User Name')).getValue()).toBe('A Name');
    expect(await (await input('Sum')).getValue()).toBe('$1.13');
    expect(await (await input('Created Date')).getValue()).toBe('2023-11-12, 08:12');
    expect(await (await input('Updated Date')).getValue()).toBe('2024-12-24, 17:57');
    expect(await (await select('Payment Status')).getValueText()).toBe('unpaid');
    expect(await (await select('Fulfillment Status')).getValueText()).toBe('pending');
    expect(await (await input('Shipping Address')).getValue()).toBe('Shipping address');
    expect(await (await input('Billing Address')).getValue()).toBe('Billing address');
  });

  it('lets only the statuses and the shipping address be edited', async () => {
    const { input, select } = await setUp();

    for (const label of ['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])
      expect(await (await input(label)).isDisabled()).toBe(true);
    expect(await (await select('Payment Status')).isDisabled()).toBe(false);
    expect(await (await select('Fulfillment Status')).isDisabled()).toBe(false);
    expect(await (await input('Shipping Address')).isDisabled()).toBe(false);
  });

  it('shows the order loading, with nothing to close or save meanwhile', async () => {
    const { text, button } = await setUp({ order: new Subject<Order>() });

    await whilePending(async () => {
      expect(text()).toContain('Loading order...');
      expect(await (await button('Close')).isDisabled()).toBe(true);
      expect(await (await button('Save')).isDisabled()).toBe(true);
    });
  });

  it('shows why the order failed to load', async () => {
    const order = new Subject<Order>();
    const { text, button, harness } = await setUp({ order });

    order.error(new HttpErrorResponse({ status: 404, error: { message: 'Order "5" not found', code: 'not-found' } }));
    await harness.fixture.whenStable();

    expect(await (await button('Close')).isDisabled()).toBe(false);
    expect(text()).toContain('Order loading failed with error');
    expect(text()).toContain('Order "5" not found (not-found)');
  });

  it('shows only the order of the url, when the previous one arrives or fails later', async () => {
    const previous = new Subject<Order>();
    const { api, harness, text } = await setUp({ order: previous });
    api.getOrder.mockReturnValueOnce(of(makeOrder({ id: '6' })));

    await harness.navigateByUrl('/orders/6');
    previous.next(makeOrder({ id: '5' }));
    previous.error(new Error('Network error'));
    await harness.fixture.whenStable();

    expect(previous.observed).toBe(false);
    expect(text()).toContain('Order #6');
    expect(text()).not.toContain('Network error');
  });

  it('loads another order when the url changes to it', async () => {
    const { api, harness, text } = await setUp();
    api.getOrder.mockReturnValueOnce(of(makeOrder({ id: '6' })));

    await harness.navigateByUrl('/orders/6');

    expect(api.getOrder).toHaveBeenLastCalledWith('6');
    expect(text()).toContain('Order #6');
  });

  describe('editing', () => {
    it('allows saving only once the order is changed', async () => {
      const context = await setUp();
      expect(await (await context.button('Save')).isDisabled()).toBe(true);

      await (await context.select('Payment Status')).clickOptions({ text: 'paid' });
      expect(await (await context.button('Save')).isDisabled()).toBe(false);

      await (await context.select('Payment Status')).clickOptions({ text: 'unpaid' });
      expect(await (await context.button('Save')).isDisabled()).toBe(true);
    });

    it('requires a shipping address, showing it as soon as the address is blank', async () => {
      const context = await setUp();

      await changeShippingAddress(context, '   ');

      const field = await context.field('Shipping Address');
      expect(await field.isControlValid()).toBe(false);
      expect(await field.getTextErrors()).toEqual(['Shipping address is required']);
      expect(await (await context.button('Save')).isDisabled()).toBe(true);

      await changeShippingAddress(context, 'Another address');
      expect(await field.getTextErrors()).toEqual([]);
      expect(await (await context.button('Save')).isDisabled()).toBe(false);
    });
  });

  describe('saving', () => {
    it('saves the changed order, shows it in the list and closes the modal', async () => {
      const context = await setUp();
      await (await context.select('Fulfillment Status')).clickOptions({ text: 'fulfilled' });
      await changeShippingAddress(context, 'Another address');

      await (await context.button('Save')).click();

      const changed = makeOrder({ fulfillmentStatus: 'fulfilled', shippingAddress: 'Another address' });
      expect(context.api.saveOrder).toHaveBeenCalledWith(changed);
      expect(context.orderList.applySavedOrder).toHaveBeenCalledWith({ ...changed, updatedDate: '2025-01-01T00:00:00.000Z' });
      expect(context.location.path()).toBe('');
      expect(await context.hasOrderDialog()).toBe(false);
      expect(await context.hasConfirmDialog()).toBe(false);
    });

    it('saves when the form is submitted, as by Enter in a field', async () => {
      const context = await setUp();
      await changeShippingAddress(context, 'Another address');

      (document.querySelector('[role="dialog"] form') as HTMLFormElement).requestSubmit();
      await context.harness.fixture.whenStable();

      expect(context.api.saveOrder).toHaveBeenCalledTimes(1);
    });

    it('shows the order saving, with nothing to edit or close meanwhile', async () => {
      const context = await setUp();
      const saved = new Subject<Order>();
      context.api.saveOrder.mockReturnValueOnce(saved);
      await changeShippingAddress(context, 'Another address');

      await (await context.button('Save')).click();

      expect(await (await context.button('Saving...')).isDisabled()).toBe(true);
      expect(await (await context.button('Close')).isDisabled()).toBe(true);
      expect(await (await context.input('Shipping Address')).isDisabled()).toBe(true);
      expect(await (await context.select('Payment Status')).isDisabled()).toBe(true);
      expect(await (await context.orderDialog()).hasHarness(MatProgressBarHarness)).toBe(true);

      saved.next(makeOrder({ shippingAddress: 'Another address' }));
      saved.complete();
      await context.settle();
      expect(context.location.path()).toBe('');
    });

    it('notifies when the order failed to be saved, keeping the changes to try again', async () => {
      const context = await setUp();
      context.api.saveOrder.mockReturnValueOnce(throwError(() => new Error('Conflict')));
      await changeShippingAddress(context, 'Another address');

      await (await context.button('Save')).click();

      expect(await (await context.overlays.getHarness(MatSnackBarHarness)).getMessage()).toBe('Conflict');
      expect(context.location.path()).toBe('/orders/5');
      expect(context.orderList.applySavedOrder).not.toHaveBeenCalled();
      expect(await (await context.input('Shipping Address')).getValue()).toBe('Another address');
      expect(await (await context.button('Save')).isDisabled()).toBe(false);
    });
  });

  describe('leaving while saving', () => {
    /** Saves a changed order and leaves it before the save completes, discarding the changes being saved. */
    const leaveWhileSaving = async (context: Context, leave: () => unknown) => {
      const saved = new Subject<Order>();
      context.api.saveOrder.mockReturnValueOnce(saved);
      await changeShippingAddress(context, 'Another address');
      await (await context.button('Save')).click();

      await whilePending(async (render) => {
        leave();
        await render();
        await (await (await context.dialog()).getHarness(MatButtonHarness.with({ text: 'Discard' }))).click();
      });
      await context.settle();

      saved.next(makeOrder({ shippingAddress: 'Another address', updatedDate: '2025-01-01T00:00:00.000Z' }));
      saved.complete();
      await context.settle();
    };

    it('saves, but does not go back again, when the order was left for the list', async () => {
      const context = await setUp();
      const back = vi.spyOn(TestBed.inject(AppNavigator), 'back');

      await leaveWhileSaving(context, () => TestBed.inject(Router).navigateByUrl('/'));

      expect(context.location.path()).toBe('');
      expect(back).not.toHaveBeenCalled();
      expect(context.orderList.applySavedOrder).toHaveBeenCalledWith(
        makeOrder({ shippingAddress: 'Another address', updatedDate: '2025-01-01T00:00:00.000Z' }),
      );
    });

    it('saves, but stays on the order the user went back to, showing that order', async () => {
      const context = await setUp({ url: '/orders/4', order: of(makeOrder({ id: '4', shippingAddress: 'Address of 4' })) });
      // As on a page load, the router follows the browser history (TestBed does not bootstrap the app)
      TestBed.inject(Router).initialNavigation();
      await context.settle();
      context.api.getOrder.mockReturnValueOnce(of(makeOrder({ id: '5' })));
      await TestBed.inject(AppNavigator).openOrder('5');
      await context.settle();

      await leaveWhileSaving(context, () => context.location.back());

      expect(context.location.path()).toBe('/orders/4');
      expect(context.text()).toContain('Order #4');
      expect(await (await context.input('Shipping Address')).getValue()).toBe('Address of 4');
      expect(context.orderList.applySavedOrder).toHaveBeenCalledTimes(1);
    });
  });

  describe('closing', () => {
    it('lets a loading order be left without asking', async () => {
      await setUp({ order: new Subject<Order>() });

      expect(await TestBed.inject(Router).navigateByUrl('/')).toBe(true);
    });

    it('lets an order that failed to load be left without asking', async () => {
      await setUp({ order: throwError(() => new Error('Network error')) });

      expect(await TestBed.inject(Router).navigateByUrl('/')).toBe(true);
    });

    it('goes back to the list at once when nothing changed', async () => {
      const context = await setUp();

      await (await context.button('Close')).click();
      await context.settle();

      expect(await context.hasOrderDialog()).toBe(false);
      expect(await context.hasConfirmDialog()).toBe(false);
      expect(context.location.path()).toBe('');
    });

    it('closes on Escape and backdrop click when nothing changed', async () => {
      const byEscape = await setUp();
      await (await byEscape.orderDialog()).close();
      await byEscape.settle();
      expect(byEscape.location.path()).toBe('');
      expect(await byEscape.hasOrderDialog()).toBe(false);

      TestBed.resetTestingModule();
      const byBackdrop = await setUp();
      (document.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();
      await byBackdrop.settle();
      expect(byBackdrop.location.path()).toBe('');
      expect(await byBackdrop.hasOrderDialog()).toBe(false);
    });

    it('asks before discarding changes, staying when not confirmed', async () => {
      const context = await setUp();
      await changeShippingAddress(context, 'Another address');

      await whilePending(async (render) => {
        await (await context.button('Close')).click();
        await render();
        const dialog = await context.dialog();
        expect(await dialog.getContentText()).toBe('Changes will be lost. Are you sure you want to close this order?');
        await (await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();
      });
      await context.settle();

      expect(context.location.path()).toBe('/orders/5');
      expect(await (await context.input('Shipping Address')).getValue()).toBe('Another address');
    });

    it('discards changes once confirmed', async () => {
      const context = await setUp();
      await changeShippingAddress(context, 'Another address');

      await whilePending(async (render) => {
        await (await context.button('Close')).click();
        await render();
        await (await (await context.dialog()).getHarness(MatButtonHarness.with({ text: 'Discard' }))).click();
      });
      await context.settle();

      expect(context.location.path()).toBe('');
      expect(await context.hasOrderDialog()).toBe(false);
      expect(context.api.saveOrder).not.toHaveBeenCalled();
    });
  });
});
