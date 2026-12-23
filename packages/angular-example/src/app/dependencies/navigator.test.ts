import { assert } from 'vitest';
import { Location } from '@angular/common';
import { SpyLocation, provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withRouterConfig } from '@angular/router';
import { AngularNavigator } from './navigator';

@Component({ template: '' })
class Page {}

suite('angular navigator', () => {
  test('open an order', async () => {
    const { navigator, router } = await setUp();

    await navigator.openOrder('5');

    assert.strictEqual(router.url, '/orders/5');
  });

  test('reject opening an order with why it failed', async () => {
    const { navigator, router, failing } = await setUp();
    failing.order = new Error('Failed to fetch dynamically imported module');

    const error = await navigator.openOrder('5').catch((error: unknown) => error);

    assert.strictEqual((error as Error).message, 'Failed to fetch dynamically imported module');
    assert.strictEqual(router.url, '/');
  });

  test('reject going back to where the order was opened from with why it failed', async () => {
    const { navigator, router, failing } = await setUp();
    await navigator.openOrder('5');
    failing.list = new Error('Failed to fetch dynamically imported module');

    const error = await navigator.close().catch((error: unknown) => error);

    assert.strictEqual((error as Error).message, 'Failed to fetch dynamically imported module');
    assert.strictEqual(router.url, '/orders/5');
  });

  test('reject replacing an order opened by a direct link with the list with why it failed', async () => {
    const { navigator, router, failing } = await setUp('/orders/5');
    failing.list = new Error('Failed to fetch dynamically imported module');

    const error = await navigator.close().catch((error: unknown) => error);

    assert.strictEqual((error as Error).message, 'Failed to fetch dynamically imported module');
    assert.strictEqual(router.url, '/orders/5');
  });

  test('close without failing, when leaving the order is not confirmed', async () => {
    const { navigator, router, leaving } = await setUp();
    await navigator.openOrder('5');
    leaving.confirmed = false;

    await navigator.close();

    assert.strictEqual(router.url, '/orders/5');
  });
});

const setUp = async (initialUrl = '/') => {
  const failing: { list?: Error; order?: Error } = {};
  const leaving = { confirmed: true };
  const failWith = (error?: Error) => {
    if (error) throw error;
    return true;
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          { path: '', component: Page, canActivate: [() => failWith(failing.list)] },
          {
            path: 'orders/:id',
            component: Page,
            canActivate: [() => failWith(failing.order)],
            canDeactivate: [() => leaving.confirmed],
          },
        ],
        withRouterConfig({ canceledNavigationResolution: 'computed', resolveNavigationPromiseOnError: true }),
      ),
      provideLocationMocks(),
      { provide: SpyLocation, useExisting: Location },
    ],
  });
  const router = TestBed.inject(Router);
  // A page load: the browser starts at the url and the router syncs with it and starts listening to popstate
  TestBed.inject(SpyLocation).setInitialPath(initialUrl);
  router.initialNavigation();
  await new Promise((resolve) => setTimeout(resolve));

  return { navigator: TestBed.inject(AngularNavigator), router, failing, leaving };
};
