import { assert } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { SpyLocation, provideLocationMocks } from '@angular/common/testing';
import { By, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AppComponent } from './app.component';
import { AppModule } from './app.module';
import { AngularNavigator } from './dependencies/navigator';
import { OrderPage } from './order';

suite('app routing', () => {
  test('shows the order list at the root', async () => {
    const app = await setUp();

    assert.isFalse(app.isListHidden());
    assert.isUndefined(app.orderPage());
    assert.strictEqual(app.title(), 'Order List — Angular Example');
  });

  test('redirects unknown urls to the order list', async () => {
    const app = await setUp('/unknown');

    assert.strictEqual(app.router.url, '/');
    assert.isFalse(app.isListHidden());
  });

  test('opens the order from the url over the hidden list', async () => {
    const app = await setUp();

    await app.navigator.open('/order?id=5');
    await app.settle();

    assert.strictEqual(app.router.url, '/order?id=5');
    assert.strictEqual(app.orderPage()?.orderId, '5');
    assert.isTrue(app.isListHidden());
    assert.strictEqual(app.title(), 'Order #5 — Angular Example');
  });

  test('closes an opened order by going back to the list', async () => {
    const app = await setUp();
    await app.navigator.open('/order?id=5');
    await app.settle();

    await app.navigator.close();
    await app.settle();

    assert.strictEqual(app.router.url, '/');
    assert.isUndefined(app.orderPage());
    assert.isFalse(app.isListHidden());
    assert.strictEqual(app.title(), 'Order List — Angular Example');

    app.location.forward();
    await app.settle();
    assert.strictEqual(app.router.url, '/order?id=5', 'the order stays in history to go forward to');
  });

  test('closes an order opened by a direct link by replacing it with the list', async () => {
    const app = await setUp('/order?id=1');

    await app.navigator.close();
    await app.settle();

    assert.strictEqual(app.router.url, '/');
    assert.isFalse(app.isListHidden());

    app.location.back();
    await app.settle();
    assert.strictEqual(app.router.url, '/', 'no history entry is left to go back to');
  });
});

const setUp = async (initialUrl = '/') => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [provideLocationMocks(), { provide: SpyLocation, useExisting: Location }],
  });

  const fixture = TestBed.createComponent(AppComponent);
  const router = TestBed.inject(Router);
  const location = TestBed.inject(SpyLocation);
  // The router reacts to popstate in a timeout, so let it run before waiting for the app to settle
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
    router,
    location,
    settle,
    title: () => TestBed.inject(Title).getTitle(),
    isListHidden: () => fixture.debugElement.query(By.css('app-order-list-page')).parent!.nativeElement.hidden,
    orderPage: () => fixture.debugElement.query(By.directive(OrderPage))?.componentInstance as OrderPage | undefined,
  };
};
