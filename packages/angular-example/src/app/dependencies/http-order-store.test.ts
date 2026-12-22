import { assert, onTestFinished, suite, test } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OrderStoreError, type OrderRecord } from '@clean-architecture-playground/core';
import { BACKEND_URL } from './backend';
import { HttpOrderStore } from './http-order-store';

suite('http order store', () => {
  test('get an order by its id', async () => {
    const { store, backend } = setUp();

    const answer = store.getOrder('5');
    const request = backend.expectOne('https://backend.test/api/orders/5');
    request.flush(order);

    assert.strictEqual(request.request.method, 'GET');
    assert.deepEqual(await answer, order);
  });

  test('list a page of orders', async () => {
    const { store, backend } = setUp();

    const answer = store.listOrders({ offset: 10, limit: 5 });
    const request = backend.expectOne((req) => req.url === 'https://backend.test/api/orders');
    request.flush({ list: [order], total: 11 });

    assert.strictEqual(request.request.method, 'GET');
    assert.strictEqual(request.request.urlWithParams, 'https://backend.test/api/orders?offset=10&limit=5');
    assert.deepEqual(await answer, { list: [order], total: 11 });
  });

  test('save an order, answering with it as saved', async () => {
    const { store, backend } = setUp();
    const savedOrder = { ...order, updatedDate: '2024-01-01T00:00:00.000Z' };

    const answer = store.saveOrder(order);
    const request = backend.expectOne('https://backend.test/api/orders/5');
    request.flush(savedOrder);

    assert.strictEqual(request.request.method, 'PUT');
    assert.deepEqual(request.request.body, order);
    assert.deepEqual(await answer, savedOrder);
  });

  test('remove an order', async () => {
    const { store, backend } = setUp();

    const answer = store.removeOrder('5');
    const request = backend.expectOne('https://backend.test/api/orders/5');
    request.flush(null, { status: 204, statusText: 'No Content' });

    assert.strictEqual(request.request.method, 'DELETE');
    assert.isUndefined(await answer);
  });

  test('fail as the backend tells', async () => {
    const { store, backend } = setUp();

    const answer = store.getOrder('5');
    backend.expectOne('https://backend.test/api/orders/5')
      .flush({ message: 'Order "5" is not found', code: 'not-found' }, { status: 404, statusText: 'Not Found' });

    const error = await answer.catch((reason: unknown) => reason);
    assert.instanceOf(error, OrderStoreError);
    assert.strictEqual((error as OrderStoreError).message, 'Order "5" is not found');
    assert.strictEqual((error as OrderStoreError).code, 'not-found');
  });

  test('fail when the backend cannot be reached', async () => {
    const { store, backend } = setUp();

    const answer = store.saveOrder(order);
    backend.expectOne('https://backend.test/api/orders/5').error(new ProgressEvent('error'), { status: 0 });

    const error = await answer.catch((reason: unknown) => reason);
    assert.instanceOf(error, OrderStoreError);
    assert.strictEqual((error as OrderStoreError).message, 'The backend is unreachable');
    assert.strictEqual((error as OrderStoreError).code, 'unreachable');
  });

  test('fail when the backend answers without telling why', async () => {
    const { store, backend } = setUp();

    const answer = store.removeOrder('5');
    backend.expectOne('https://backend.test/api/orders/5').flush('Bad Gateway', { status: 502, statusText: 'Bad Gateway' });

    const error = await answer.catch((reason: unknown) => reason);
    assert.instanceOf(error, OrderStoreError);
    assert.strictEqual((error as OrderStoreError).message, 'The backend failed with 502 Bad Gateway');
  });

  test('cancel the request when aborted', async () => {
    const { store, backend } = setUp();
    const abortController = new AbortController();

    const answer = store.listOrders({ offset: 0, limit: 10 }, { signal: abortController.signal });
    const request = backend.expectOne((req) => req.url === 'https://backend.test/api/orders');
    abortController.abort(new DOMException('Left the page', 'AbortError'));

    assert.isTrue(request.cancelled);
    assert.strictEqual(((await answer.catch((reason: unknown) => reason)) as DOMException).message, 'Left the page');
  });

  test('send nothing when already aborted', async () => {
    const { store, backend } = setUp();

    const answer = store.getOrder('5', { signal: AbortSignal.abort() });

    assert.strictEqual(((await answer.catch((reason: unknown) => reason)) as DOMException).name, 'AbortError');
    backend.expectNone('https://backend.test/api/orders/5');
  });
});

const setUp = () => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: BACKEND_URL, useValue: 'https://backend.test/api' },
    ],
  });
  const backend = TestBed.inject(HttpTestingController);
  onTestFinished(() => backend.verify());
  return { store: TestBed.inject(HttpOrderStore), backend };
};

const order: OrderRecord = {
  id: '5',
  createdDate: '2023-01-29T08:00:00.000Z',
  updatedDate: '2023-02-03T08:00:00.000Z',
  user: '5',
  sum: 395.95,
  paymentStatus: 'paid',
  fulfillmentStatus: 'fulfilled',
  shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
};
