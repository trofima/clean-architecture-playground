import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppNavigator } from './app-navigator';

@Component({ template: '' })
class Page {}

describe('AppNavigator', () => {
  const setUp = async (initialUrl: string) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Page },
          { path: 'orders/:id', component: Page },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create(initialUrl);
    const router = TestBed.inject(Router);
    // As on a page load, the router starts following the browser history (TestBed does not bootstrap the app)
    router.initialNavigation();
    const location = TestBed.inject(Location);
    // Going back through history ends with a popstate, which the router handles on a timeout
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
    };
    return { navigator: TestBed.inject(AppNavigator), router, location, settle };
  };

  it('opens an order', async () => {
    const { navigator, router } = await setUp('/');

    await navigator.openOrder('5');

    expect(router.url).toBe('/orders/5');
  });

  it('goes back through history to where an order was opened from', async () => {
    const { navigator, router, location, settle } = await setUp('/');
    await navigator.openOrder('5');

    await navigator.back();
    await settle();

    expect(router.url).toBe('/');
    location.forward();
    await settle();
    expect(router.url).toBe('/orders/5');
  });

  it('replaces an order opened by a direct link with the order list', async () => {
    const { navigator, router, location, settle } = await setUp('/orders/5');

    await navigator.back();
    await settle();

    expect(router.url).toBe('/');
    location.back();
    await settle();
    // No order is left in history to go back to
    expect(router.url).toBe('/');
  });
});
